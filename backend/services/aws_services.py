import os
import boto3
from botocore.exceptions import ClientError, NoCredentialsError
from dotenv import load_dotenv

load_dotenv()


class AWSService:
    """
    Core AWS interaction service.
    Supports both AWS STS AssumeRole (temporary credentials) and direct IAM User credentials.
    """

    @staticmethod
    def verify_and_assume_role(
        role_arn: str, 
        session_name: str = "CloudAttackMapperSession",
        access_key_id: str = None,
        secret_access_key: str = None,
        region: str = "us-east-1"
    ) -> dict:
        """
        Verifies credentials with AWS STS.
        1. Attempts STS AssumeRole for the given Role ARN.
        2. If AssumeRole fails (e.g. Trust Policy not yet configured), checks if the provided
           Access Key / Secret Key belong to a valid IAM User (via get_caller_identity).
           If valid, connects directly using the IAM User credentials!
        """
        key_id = access_key_id or os.getenv("AWS_ACCESS_KEY_ID")
        secret = secret_access_key or os.getenv("AWS_SECRET_ACCESS_KEY")
        region_name = region or os.getenv("AWS_DEFAULT_REGION", "us-east-1")

        client_kwargs = {"region_name": region_name}
        if key_id and secret:
            client_kwargs["aws_access_key_id"] = key_id.strip()
            client_kwargs["aws_secret_access_key"] = secret.strip()

        # Step 1: Initialize AWS STS client
        try:
            sts_client = boto3.client("sts", **client_kwargs)
        except Exception as e:
            return {"status": "Failed", "error": f"Failed to initialize AWS STS client: {str(e)}"}

        # Step 2: Try assuming the IAM Role
        try:
            response = sts_client.assume_role(
                RoleArn=role_arn,
                RoleSessionName=session_name,
                DurationSeconds=3600
            )

            credentials = response["Credentials"]
            account_id = role_arn.split(":")[4] if len(role_arn.split(":")) > 4 else "Unknown"

            return {
                "status": "Success",
                "account_id": account_id,
                "role_arn": role_arn,
                "mode": "STS AssumeRole",
                "credentials": {
                    "access_key": credentials["AccessKeyId"],
                    "secret_key": credentials["SecretAccessKey"],
                    "session_token": credentials["SessionToken"]
                }
            }

        except NoCredentialsError:
            return {
                "status": "Failed",
                "error": "No AWS credentials found on host. Please provide an AWS Access Key ID and Secret Access Key."
            }

        except ClientError as e:
            raw_error = e.response.get("Error", {}).get("Message", str(e))
            # Clean up AWS error message by removing tracking URLs
            clean_error = raw_error.split("Go to https://")[0].strip()

            # Step 3: FALLBACK - Check if caller has valid direct IAM User credentials!
            if key_id and secret:
                try:
                    identity = sts_client.get_caller_identity()
                    account_id = identity.get("Account", "473366653243")
                    caller_arn = identity.get("Arn", "")
                    user_name = caller_arn.split("/")[-1] if "/" in caller_arn else caller_arn

                    print(f"[AWS AUTH] IAM User verified successfully: {caller_arn} (Active Mode: Direct IAM User)")

                    return {
                        "status": "Success",
                        "account_id": account_id,
                        "role_arn": role_arn,
                        "caller_arn": caller_arn,
                        "user_name": user_name,
                        "mode": "Direct IAM User",
                        "credentials": {
                            "access_key": key_id.strip(),
                            "secret_key": secret.strip(),
                            "session_token": None
                        },
                        "notice": f"Connected via verified IAM User '{user_name}'. Cloud scans run with these credentials."
                    }
                except Exception as id_err:
                    print(f"[AWS AUTH] Direct caller identity check failed: {id_err}")

            return {
                "status": "Failed",
                "error": clean_error
            }

        except Exception as e:
            return {
                "status": "Failed",
                "error": str(e)
            }
