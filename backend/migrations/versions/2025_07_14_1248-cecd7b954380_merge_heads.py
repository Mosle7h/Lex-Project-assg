"""Merge heads

Revision ID: cecd7b954380
Revises: 4b5e4b955581, 8eacf26426a1
Create Date: 2025-07-14 12:48:08.933690

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'cecd7b954380'
down_revision: Union[str, None] = ('4b5e4b955581', '8eacf26426a1')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass
