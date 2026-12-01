"""make event and entity fields nullable and add fk actions

Revision ID: f4194d055e8a
Revises: 58947f00d13e
Create Date: 2026-12-01 07:31:08.620517

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = 'f4194d055e8a'
down_revision: Union[str, Sequence[str], None] = '58947f00d13e'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.alter_column(
        'entities',
        'initial_description',
        existing_type=sa.Text(length=7000),
        nullable=True,
    )
    op.alter_column(
        'entities',
        'initial_traits',
        existing_type=sa.JSON(),
        nullable=True,
    )
    op.drop_constraint('entities_events_ibfk_1', 'entities_events', type_='foreignkey')
    op.drop_constraint('entities_events_ibfk_2', 'entities_events', type_='foreignkey')
    op.alter_column(
        'entities_events',
        'entity_content_text',
        existing_type=sa.Text(length=7000),
        nullable=True,
    )
    op.alter_column(
        'entities_events',
        'entity_traits',
        existing_type=sa.JSON(),
        nullable=True,
    )
    op.create_foreign_key(
        'fk_entities_events_entity_id_entities',
        'entities_events',
        'entities',
        ['entity_id'],
        ['id'],
        ondelete='CASCADE',
    )
    op.create_foreign_key(
        'fk_entities_events_event_id_events',
        'entities_events',
        'events',
        ['event_id'],
        ['id'],
        ondelete='CASCADE',
    )
    op.drop_constraint('events_ibfk_1', 'events', type_='foreignkey')
    op.alter_column(
        'events',
        'content_text',
        existing_type=sa.Text(length=10000),
        nullable=True,
    )
    op.alter_column(
        'events',
        'previous_event_id',
        existing_type=sa.Integer(),
        nullable=True,
    )
    op.create_foreign_key(
        'fk_events_previous_event_id_events',
        'events',
        'events',
        ['previous_event_id'],
        ['id'],
        ondelete='SET NULL',
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_constraint('fk_events_previous_event_id_events', 'events', type_='foreignkey')
    op.alter_column(
        'events',
        'previous_event_id',
        existing_type=sa.Integer(),
        nullable=False,
    )
    op.alter_column(
        'events',
        'content_text',
        existing_type=sa.Text(length=10000),
        nullable=False,
    )
    op.create_foreign_key(
        'events_ibfk_1',
        'events',
        'events',
        ['previous_event_id'],
        ['id'],
    )
    op.drop_constraint('fk_entities_events_event_id_events', 'entities_events', type_='foreignkey')
    op.drop_constraint('fk_entities_events_entity_id_entities', 'entities_events', type_='foreignkey')
    op.alter_column(
        'entities_events',
        'entity_traits',
        existing_type=sa.JSON(),
        nullable=False,
    )
    op.alter_column(
        'entities_events',
        'entity_content_text',
        existing_type=sa.Text(length=7000),
        nullable=False,
    )
    op.create_foreign_key(
        'entities_events_ibfk_2',
        'entities_events',
        'events',
        ['event_id'],
        ['id'],
    )
    op.create_foreign_key(
        'entities_events_ibfk_1',
        'entities_events',
        'entities',
        ['entity_id'],
        ['id'],
    )
    op.alter_column(
        'entities',
        'initial_traits',
        existing_type=sa.JSON(),
        nullable=False,
    )
    op.alter_column(
        'entities',
        'initial_description',
        existing_type=sa.Text(length=7000),
        nullable=False,
    )
