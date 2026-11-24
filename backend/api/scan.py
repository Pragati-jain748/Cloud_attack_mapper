from fastapi import APIRouter, Depends, HTTPException, status, Body
from sqlalchemy.orm import Session
from datetime import datetime
from typing import Optional, Dict, Any
from app.database import get_db
from models.scan import ScanHistory
from models.connection import AWSConnection
from services.aws_services import AWSService
from services.aws_scanner import AWSScannerService
from services.graph_builder import CloudGraphBuilder

router = APIRouter(prefix="/scan", tags=["Cloud Scanning & Graph"])


def get_credentials_for_user(user_id: int, db: Session):
    """
    Looks up user's connected AWS IAM Role and returns temporary STS credentials.
    """
    if not user_id:
        return None

    conn = db.query(AWSConnection).filter(
        AWSConnection.user_id == user_id,
        AWSConnection.status.like("Connected%")
    ).order_by(AWSConnection.id.desc()).first()

    if conn and conn.role_arn:
        assume_result = AWSService.verify_and_assume_role(conn.role_arn)
        if assume_result.get("status") == "Success":
            return assume_result.get("credentials")
        else:
            print(f"[AWS SCAN] AssumeRole note for {conn.role_arn}: {assume_result.get('error')}")

    return None


@router.post("/start", status_code=status.HTTP_200_OK)
@router.post("/trigger", status_code=status.HTTP_200_OK)
def trigger_scan(
    payload: Optional[Dict[str, Any]] = Body(None),
    user_id: int = 1,
    db: Session = Depends(get_db)
):
    """
    Triggers an on-demand scan of the connected AWS environment.
    If an IAM Role is connected, performs a live scan of AWS resources.
    Accepts both query params and optional JSON body.
    """
    effective_user_id = (payload.get("user_id") if payload and "user_id" in payload else user_id) or 1
    credentials = get_credentials_for_user(effective_user_id, db)
    is_live = credentials is not None

    # Scan resources using live AWS credentials or configured topology
    scanned_data = AWSScannerService.scan_resources(credentials=credentials)

    total_count = (
        len(scanned_data.get("ec2_instances", [])) +
        len(scanned_data.get("s3_buckets", [])) +
        len(scanned_data.get("iam_roles", [])) +
        len(scanned_data.get("security_groups", [])) +
        len(scanned_data.get("rds_databases", []))
    )

    # Build graph and serialize for frontend
    graph = CloudGraphBuilder.build_resource_graph(scanned_data)
    graph_ui = CloudGraphBuilder.serialize_graph_for_ui(graph)

    # Save to scan history with local server datetime
    now = datetime.now()
    scan_record = ScanHistory(
        user_id=effective_user_id,
        scan_status="Completed",
        total_resources=total_count,
        findings_summary={
            "nodes_count": len(graph_ui["nodes"]),
            "edges_count": len(graph_ui["edges"]),
            "is_live_aws": is_live
        },
        completed_at=now
    )
    db.add(scan_record)
    db.commit()
    db.refresh(scan_record)

    return {
        "message": "AWS Scan completed successfully.",
        "scan_id": scan_record.id,
        "is_live_aws": is_live,
        "total_resources": total_count,
        "completed_at": now.isoformat(),
        "completed_time": now.strftime("%I:%M %p"),
        "completed_date": now.strftime("%b %d, %Y • %I:%M %p"),
        "graph": graph_ui,
        "raw_resources": scanned_data
    }


@router.get("/graph", status_code=status.HTTP_200_OK)
def get_latest_graph(user_id: int = 1, db: Session = Depends(get_db)):
    """
    Returns the latest cloud relationship graph for the interactive graph visualizer.
    """
    credentials = get_credentials_for_user(user_id, db)
    scanned_data = AWSScannerService.scan_resources(credentials=credentials)
    graph = CloudGraphBuilder.build_resource_graph(scanned_data)
    return CloudGraphBuilder.serialize_graph_for_ui(graph)


@router.get("/resources", status_code=status.HTTP_200_OK)
def get_scanned_resources(user_id: int = 1, db: Session = Depends(get_db)):
    """
    Returns raw inventory of indexed AWS resources for Resource Explorer.
    """
    credentials = get_credentials_for_user(user_id, db)
    return AWSScannerService.scan_resources(credentials=credentials)


@router.get("/history", status_code=status.HTTP_200_OK)
def get_scan_history(user_id: int = 1, db: Session = Depends(get_db)):
    """
    Returns scan history logs for the user from the database.
    """
    history = db.query(ScanHistory).filter(
        ScanHistory.user_id == user_id
    ).order_by(ScanHistory.id.desc()).limit(10).all()

    if not history:
        # Create an initial record if none exists yet
        initial_scan = ScanHistory(
            user_id=user_id,
            scan_status="Completed",
            total_resources=13,
            findings_summary={"nodes_count": 8, "edges_count": 7, "is_live_aws": False},
            completed_at=datetime.now()
        )
        db.add(initial_scan)
        db.commit()
        db.refresh(initial_scan)
        history = [initial_scan]

    return [
        {
            "id": h.id,
            "date": h.completed_at.strftime("%b %d, %Y • %I:%M %p") if h.completed_at else "Just now",
            "timestamp": h.completed_at.isoformat() if h.completed_at else None,
            "type": "Full Infrastructure Scan",
            "total_resources": h.total_resources,
            "status": h.scan_status or "Completed",
            "findings_summary": h.findings_summary or {}
        }
        for h in history
    ]
