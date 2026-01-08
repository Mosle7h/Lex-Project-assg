"""add_default_concept_flags

Revision ID: 8eacf26426a1
Revises: f14dd5a7843a
Create Date: 2025-07-10 04:06:58.148631

"""
from typing import Sequence, Union
from datetime import datetime
import uuid
from alembic import op
import sqlalchemy as sa
from sqlalchemy import text


# revision identifiers, used by Alembic.
revision: str = '8eacf26426a1'
down_revision: Union[str, None] = 'f14dd5a7843a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Insert default concept flags for all existing concept projects
    connection = op.get_bind()
    
    # Get all existing concept projects
    result = connection.execute(text("SELECT id FROM concept_project"))
    project_ids = [row[0] for row in result.fetchall()]
    
    # Default flags to create
    default_flags = ["IN PROGRESS", "CHECK", "DONE"]
    
    # Insert default flags for each project
    for project_id in project_ids:
        for flag_name in default_flags:
            # Check if flag already exists for this project
            existing = connection.execute(
                text("SELECT id FROM concept_flag WHERE project_id = :project_id AND name = :name"),
                {"project_id": project_id, "name": flag_name}
            ).fetchone()
            
            if not existing:
                connection.execute(
                    text("""
                        INSERT INTO concept_flag (id, project_id, name, created_at, updated_at) 
                        VALUES (:id, :project_id, :name, :created_at, :updated_at)
                    """),
                    {
                        "id": uuid.uuid4(),
                        "project_id": project_id,
                        "name": flag_name,
                        "created_at": datetime.utcnow(),
                        "updated_at": datetime.utcnow()
                    }
                )


def downgrade() -> None:
    # Remove the default flags (optional - be careful with this)
    connection = op.get_bind()
    default_flags = ["IN PROGRESS", "CHECK", "DONE"]
    
    for flag_name in default_flags:
        connection.execute(
            text("DELETE FROM concept_flag WHERE name = :name"),
            {"name": flag_name}
        )