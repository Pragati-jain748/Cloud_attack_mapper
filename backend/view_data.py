import sys
from app.database import SessionLocal
from models.user import User
from models.connection import AWSConnection
from models.scan import ScanHistory

def show_data():
    db = SessionLocal()
    try:
        print("\n" + "="*50)
        print("          REGISTERED USERS (users table)          ")
        print("="*50)
        users = db.query(User).all()
        if not users:
            print("No users found in database.")
        else:
            for u in users:
                print(f"ID: {u.id} | Email: {u.email} | Role: {u.role} | Created: {u.created_at}")

        print("\n" + "="*50)
        print("      AWS CONNECTIONS (aws_connections table)     ")
        print("="*50)
        connections = db.query(AWSConnection).all()
        if not connections:
            print("No AWS connections found in database.")
        else:
            for c in connections:
                print(f"ID: {c.id} | User ID: {c.user_id} | Role ARN: {c.role_arn} | Account: {c.account_id} | Status: {c.status}")

        print("\n" + "="*50)
        print("        SCAN HISTORY (scan_history table)         ")
        print("="*50)
        scans = db.query(ScanHistory).all()
        if not scans:
            print("No scan records found in database.")
        else:
            for s in scans:
                print(f"ID: {s.id} | User ID: {s.user_id} | Status: {s.scan_status} | Resources: {s.total_resources}")
        print("="*50 + "\n")
    except Exception as e:
        print(f"Error connecting to database: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    show_data()

