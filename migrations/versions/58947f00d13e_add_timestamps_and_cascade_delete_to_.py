"""add timestamps and cascade delete to projects

Revision ID: 58947f00d13e
Revises: 3287518c7b7e
Create Date: 2026-11-30 02:11:03.939727

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
import backend.app.database.base


# revision identifiers, used by Alembic.
revision: str = '58947f00d13e'
down_revision: Union[str, Sequence[str], None] = '3287518c7b7e'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.drop_constraint('entities_ibfk_1', 'entities', type_='foreignkey')
    op.create_foreign_key(
        'fk_entities_project_id_projects',
        'entities',
        'projects',
        ['project_id'],
        ['id'],
        ondelete='CASCADE',
    )
    op.drop_constraint('events_ibfk_2', 'events', type_='foreignkey')
    op.create_foreign_key(
        'fk_events_project_id_projects',
        'events',
        'projects',
        ['project_id'],
        ['id'],
        ondelete='CASCADE',
    )
    op.add_column(
        'projects',
        sa.Column(
            'created_at',
            backend.app.database.base.UTCDateTime(),
            nullable=False,
            server_default=sa.func.now(),
        ),
    )
    op.add_column(
        'projects',
        sa.Column(
            'updated_at',
            backend.app.database.base.UTCDateTime(),
            nullable=False,
            server_default=sa.func.now(),
        ),
    )
    op.drop_constraint('projects_ibfk_1', 'projects', type_='foreignkey')
    op.create_foreign_key(
        'fk_projects_user_id_users',
        'projects',
        'users',
        ['user_id'],
        ['id'],
        ondelete='CASCADE',
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_constraint('fk_projects_user_id_users', 'projects', type_='foreignkey')
    op.create_foreign_key('projects_ibfk_1', 'projects', 'users', ['user_id'], ['id'])
    op.drop_column('projects', 'updated_at')
    op.drop_column('projects', 'created_at')
    op.drop_constraint('fk_events_project_id_projects', 'events', type_='foreignkey')
    op.create_foreign_key('events_ibfk_2', 'events', 'projects', ['project_id'], ['id'])
    op.drop_constraint('fk_entities_project_id_projects', 'entities', type_='foreignkey')
    op.create_foreign_key('entities_ibfk_1', 'entities', 'projects', ['project_id'], ['id'])
