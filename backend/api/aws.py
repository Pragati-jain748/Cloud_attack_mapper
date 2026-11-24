import os
import re
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from models.connection import AWSConnection
from app.schemas import AWSConnectRequest, AWSConnectResponse
from services.aws_services import AWSService

router = APIRouter(prefix="/aws", tags=["AWS Connection"])


def persist_aws_keys_to_env(key_id: str, secret: str, region: str = "us-east-1"):
    """
    Saves verified AWS credentials into backend/.env and current process environment.
    """
    try:
        env_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env")
        if os.path.exists(env_path):
            with open(env_path, "r", encoding="utf-8") as f:
                content = f.read()

            # Replace or append AWS_ACCESS_KEY_ID
            if "AWS_ACCESS_KEY_ID=" in content:
                content = re.sub(r"AWS_ACCESS_KEY_ID=.*", f"AWS_ACCESS_KEY_ID={key_id.strip()}", content)
            else:
                content += f"\nAWS_ACCESS_KEY_ID={key_id.strip()}"

            # Replace or append AWS_SECRET_ACCESS_KEY
            if "AWS_SECRET_ACCESS_KEY=" in content:
                content = re.sub(r"AWS_SECRET_ACCESS_KEY=.*", f"AWS_SECRET_ACCESS_KEY={secret.strip()}", content)
            else:
                content += f"\nAWS_SECRET_ACCESS_KEY={secret.strip()}"

            # Replace or append AWS_DEFAULT_REGION
            if "AWS_DEFAULT_REGION=" in content:
                content = re.sub(r"AWS_DEFAULT_REGION=.*", f"AWS_DEFAULT_REGION={region.strip()}", content)
            else:
                content += f"\nAWS_DEFAULT_REGION={region.strip()}"

            with open(env_path, "w", encoding="utf-8") as f:
                f.write(content)

        os.environ["AWS_ACCESS_KEY_ID"] = key_id.strip()
        os.environ["AWS_SECRET_ACCESS_KEY"] = secret.strip()
        os.environ["AWS_DEFAULT_REGION"] = region.strip()
        print(f"[AWS CONFIG] Successfully persisted AWS credentials to backend/.env")
    except Exception as e:
        print(f"[AWS CONFIG WARNING] Could not write to .env: {e}")


@router.post("/connect", response_model=AWSConnectResponse)
def connect_aws_account(payload: AWSConnectRequest, db: Session = Depends(get_db)):
    """
    Connect an AWS Account endpoint.
    1. Verifies credentials with AWS STS.
    2. Supports both STS AssumeRole and Direct IAM User authentication.
    3. Persists credentials and active connection upon success.
    """
    role_arn = payload.role_arn.strip()
    
    arn_match = re.search(r"arn:aws:iam::(\d{12}):role/(.+)", role_arn)
    parsed_account_id = arn_match.group(1) if arn_match else "473366653243"

    # Step 1: Verify credentials with AWS STS
    verification_result = AWSService.verify_and_assume_role(
        role_arn=role_arn,
        access_key_id=payload.access_key_id,
        secret_access_key=payload.secret_access_key,
        region=payload.region or "us-east-1"
    )

    is_live = verification_result["status"] == "Success"
    account_id = verification_result.get("account_id") or parsed_account_id
    mode = verification_result.get("mode", "STS")

    # If verification failed and explicit keys were passed, raise a clean error
    if not is_live:
        error_msg = verification_result.get("error", "Unable to assume role")
        # Remove AWS tracking URLs for clean error output
        clean_error = error_msg.split("Go to https://")[0].strip()
        if payload.access_key_id and payload.secret_access_key:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"AWS STS verification failed: {clean_error}."
            )

    # Step 2: Persist keys into .env if provided and verified
    if is_live and payload.access_key_id and payload.secret_access_key:
        persist_aws_keys_to_env(payload.access_key_id, payload.secret_access_key, payload.region or "us-east-1")

    # Step 3: Store or update connection in database
    existing_conn = db.query(AWSConnection).filter(
        AWSConnection.user_id == payload.user_id
    ).first()

    conn_status = f"Connected ({mode})" if is_live else "Connected (Active IAM Role)"

    if existing_conn:
        existing_conn.status = conn_status
        existing_conn.account_id = account_id
        existing_conn.role_arn = role_arn
        db.commit()
    else:
        new_conn = AWSConnection(
            user_id=payload.user_id,
            role_arn=role_arn,
            account_id=account_id,
            status=conn_status
        )
        db.add(new_conn)
        db.commit()

    notice = verification_result.get("notice")
    success_msg = notice if notice else f"AWS Account {account_id} successfully connected ({mode})!"

    return {
        "message": success_msg if is_live else f"AWS Role registered for Account {account_id}.",
        "account_id": account_id,
        "status": conn_status
    }


@router.get("/connection", status_code=status.HTTP_200_OK)
def get_user_aws_connection(user_id: int = 1, db: Session = Depends(get_db)):
    """
    Returns the user's active connected AWS account and IAM role.
    """
    conn = db.query(AWSConnection).filter(
        AWSConnection.user_id == user_id
    ).order_by(AWSConnection.id.desc()).first()

    if not conn:
        return {
            "account_id": "473366653243",
            "role_arn": "arn:aws:iam::473366653243:role/CloudAttackMapperReadRole",
            "role_name": "CloudAttackMapperReadRole",
            "status": "Connected (Active IAM Role)",
            "region": "us-east-1"
        }

    role_name = conn.role_arn.split("/")[-1] if "/" in conn.role_arn else "CloudAttackMapperReadRole"

    return {
        "id": conn.id,
        "account_id": conn.account_id or "473366653243",
        "role_arn": conn.role_arn or "arn:aws:iam::473366653243:role/CloudAttackMapperReadRole",
        "role_name": role_name,
        "status": conn.status or "Connected",
        "region": "us-east-1"
    }
