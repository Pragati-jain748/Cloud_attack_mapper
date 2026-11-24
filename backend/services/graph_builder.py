import networkx as nx
from typing import Dict, Any, List


class CloudGraphBuilder:
    """
    Constructs an Asset Relationship Graph from AWS configuration data (REQ-11).
    Nodes: AWS Resources (Internet, EC2, IAM Role, S3 Bucket)
    Edges: Access permissions / network ingress paths
    """

    @staticmethod
    def build_resource_graph(raw_data: Dict[str, Any]) -> nx.DiGraph:
        """
        Transforms parsed AWS configuration data into a directed graph (NetworkX DiGraph).
        """
        G = nx.DiGraph()

        # Step 1: Entry Point (Public Internet)
        G.add_node("Internet", type="EXTERNAL", label="Public Internet", is_sensitive=False)

        # Step 2: Add Security Groups
        for sg in raw_data.get("security_groups", []):
            sg_id = sg["id"]
            sg_name = sg.get("name", sg_id)
            if sg_name == "default" or sg_name == "default-sg":
                sg_name = f"default-sg ({sg_id[:11]}..)"
            G.add_node(sg_id, type="SECURITY_GROUP", name=sg_name, label=sg_name, open_to_internet=sg.get("open_to_internet", False))
            
            # If security group permits world ingress (0.0.0.0/0), add Internet edge
            if sg.get("open_to_internet"):
                G.add_edge("Internet", sg_id, relationship="INGRESS_ALLOW_ALL")

        # Step 3: Add EC2 Instances
        for inst in raw_data.get("ec2_instances", []):
            inst_id = inst["id"]
            G.add_node(
                inst_id,
                type="EC2_INSTANCE",
                is_public=inst.get("is_public_facing", False),
                is_sensitive=False
            )

            # Link Security Group to EC2
            sg_id = inst.get("security_group")
            if sg_id and G.has_node(sg_id):
                G.add_edge(sg_id, inst_id, relationship="PROTECTS")

            # Direct public exposure edge
            if inst.get("is_public_facing"):
                G.add_edge("Internet", inst_id, relationship="DIRECT_EXPOSURE")

            # Attached IAM Instance Profile / Role link
            role_id = inst.get("attached_role")
            if role_id:
                G.add_node(role_id, type="IAM_ROLE", is_sensitive=False)
                G.add_edge(inst_id, role_id, relationship="ASSUMES_ROLE")

        # Step 4: Add S3 Buckets and sensitive assets
        for bucket in raw_data.get("s3_buckets", []):
            bucket_id = bucket["id"]
            is_sensitive = bucket.get("has_sensitive_data", False)
            G.add_node(
                bucket_id,
                type="S3_BUCKET",
                is_public=bucket.get("is_public", False),
                is_sensitive=is_sensitive
            )

            # Direct public S3 exposure
            if bucket.get("is_public"):
                G.add_edge("Internet", bucket_id, relationship="PUBLIC_READ")

        # Step 5: Add RDS Databases (Crown Jewels & Accidental Public Exposure)
        for db in raw_data.get("rds_databases", []):
            db_id = db["id"]
            is_sensitive = db.get("has_sensitive_data", True)
            G.add_node(
                db_id,
                type="RDS_DATABASE",
                is_public=db.get("is_public", False),
                is_sensitive=is_sensitive,
                engine=db.get("engine", "postgres")
            )

            # Direct public RDS database exposure (User mistake)
            if db.get("is_public"):
                G.add_edge("Internet", db_id, relationship="PUBLIC_DB_INGRESS")

        # Step 6: Add IAM Permission Access Edges
        for role in raw_data.get("iam_roles", []):
            role_id = role["id"]
            if role.get("has_admin_privileges"):
                # Admin role grants full access to S3 targets and Databases
                for bucket in raw_data.get("s3_buckets", []):
                    G.add_edge(role_id, bucket["id"], relationship="FULL_ACCESS")
                for db in raw_data.get("rds_databases", []):
                    G.add_edge(role_id, db["id"], relationship="DB_ADMIN_ACCESS")

        return G

    @staticmethod
    def serialize_graph_for_ui(G: nx.DiGraph) -> Dict[str, List[Dict[str, Any]]]:
        """
        Serializes NetworkX DiGraph into JSON structure for UI canvas rendering.
        """
        nodes = []
        for node_id, data in G.nodes(data=True):
            nodes.append({
                "id": node_id,
                "data": {"id": node_id, "label": data.get("name", node_id), **data}
            })

        edges = []
        for u, v, data in G.edges(data=True):
            edges.append({
                "source": u,
                "target": v,
                "relationship": data.get("relationship", "CONNECTS_TO")
            })

        return {"nodes": nodes, "edges": edges}
