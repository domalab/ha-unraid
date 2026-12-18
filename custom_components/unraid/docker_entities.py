"""Stable Docker entity identities, inventory selection, and URL validation."""

from __future__ import annotations

from enum import Enum
from typing import TYPE_CHECKING
from urllib.parse import urlsplit

from unraid_api.models import DockerContainer

from .entity_lifecycle import EntityLifecycle

if TYPE_CHECKING:
    from collections.abc import Callable

    from homeassistant.helpers.entity import Entity

    from .coordinator import UnraidSystemCoordinator
    from .entity_lifecycle import RegistryKey


def container_name(name: str) -> str:
    """Return the stable Docker entity key."""
    return name.lstrip("/")


def validated_http_url(value: str | None) -> str | None:
    """Return stripped URL if it uses http(s) with a valid host and port."""
    if not value:
        return None
    cleaned = value.strip()
    try:
        parsed = urlsplit(cleaned)
        if parsed.scheme not in {"http", "https"} or not parsed.hostname:
            return None
        _ = parsed.port  # Access validates numeric range and syntax.
    except ValueError:
        return None
    return cleaned


class DockerEntityKind(Enum):
    """Stable prefixes and suffixes used by Docker factories and cleanup."""

    SWITCH = ("switch", "container_switch_", "")
    AUTOSTART = ("switch", "container_autostart_", "")
    RESTART = ("button", "container_restart_", "")
    PAUSE = ("button", "container_pause_", "")
    UNPAUSE = ("button", "container_unpause_", "")
    UPDATE = ("update", "container_update_", "")
    CPU = ("sensor", "container_", "_cpu")
    MEMORY = ("sensor", "container_", "_memory")
    MEMORY_PCT = ("sensor", "container_", "_memory_pct")
    MEMORY_USED = ("sensor", "container_", "_memory_used")
    MEMORY_LIMIT = ("sensor", "container_", "_memory_limit")
    LEGACY_UPDATE = ("binary_sensor", "container_", "_update")

    def resource_id(self, name: str) -> str:
        """Build the resource ID for a container."""
        _, prefix, suffix = self.value
        return f"{prefix}{container_name(name)}{suffix}"

    def registry_key(self, server_prefix: str, name: str) -> RegistryKey:
        """Build the platform-scoped registry identity."""
        platform, _, _ = self.value
        return platform, f"{server_prefix}{self.resource_id(name)}"

    def matches(self, resource_id: str, platform: str | None) -> bool:
        """Identify registry entries for this kind, including old entries."""
        domain, prefix, suffix = self.value
        return (
            (platform is None or platform == domain)
            and len(resource_id) > len(prefix) + len(suffix)
            and resource_id.startswith(prefix)
            and resource_id.endswith(suffix)
        )


def is_docker_resource_id(resource_id: str, platform: str | None = None) -> bool:
    """Recognize Docker resource IDs without matching aggregate entities."""
    return any(kind.matches(resource_id, platform) for kind in DockerEntityKind)


# Server-level container update entities (platform, resource ID). They exist
# only while Docker monitoring and container updates are on (ADR 0006).
SERVER_CONTAINER_UPDATE_RESOURCE_IDS: frozenset[tuple[str, str]] = frozenset(
    {
        ("sensor", "container_updates_count"),
        ("button", "update_all_containers"),
        ("button", "check_container_updates"),
    }
)

# Server-level Docker entities (platform, resource ID). They exist only while
# Docker monitoring is on (ADR 0006).
SERVER_DOCKER_RESOURCE_IDS: frozenset[tuple[str, str]] = (
    frozenset(
        {
            ("sensor", "docker_total_cpu"),
            ("sensor", "docker_total_memory_pct"),
            ("sensor", "docker_total_memory_bytes"),
        }
    )
    | SERVER_CONTAINER_UPDATE_RESOURCE_IDS
)


def is_docker_monitoring_resource_id(
    resource_id: str, platform: str | None = None
) -> bool:
    """
    Recognize per-container and server-level Docker resource IDs.

    Server-level IDs match only on their own platform.
    """
    return (
        is_docker_resource_id(resource_id, platform)
        or (platform, resource_id) in SERVER_DOCKER_RESOURCE_IDS
    )


def is_container_update_resource_id(
    resource_id: str, platform: str | None = None
) -> bool:
    """
    Recognize container update resource IDs.

    Matches the per-container update entities and update-available binary
    sensors, and the server-level update count sensor and update buttons.
    Server-level IDs match only on their own platform.
    """
    return (
        DockerEntityKind.UPDATE.matches(resource_id, platform)
        or DockerEntityKind.LEGACY_UPDATE.matches(resource_id, platform)
        or (platform, resource_id) in SERVER_CONTAINER_UPDATE_RESOURCE_IDS
    )


class DockerEntityLifecycle(EntityLifecycle[DockerContainer]):
    """Select inventory and name keys for Docker resources."""

    def __init__(self, enabled: bool = True, *, updates_enabled: bool = True) -> None:
        """Track Docker names without their leading slash."""
        super().__init__(
            "Docker",
            lambda data: data.containers,
            lambda container: container_name(container.name),
        )
        self._enabled = enabled
        self._updates_enabled = updates_enabled

    @property
    def enabled(self) -> bool:
        """Return whether Docker monitoring is on."""
        return self._enabled

    @property
    def updates_enabled(self) -> bool:
        """Return whether Docker monitoring and container updates are both on."""
        return self._enabled and self._updates_enabled

    def async_register_platform(
        self,
        coordinator: UnraidSystemCoordinator,
        async_add_entities: Callable[[list[Entity]], None],
        create_entities: Callable[[DockerContainer], list[Entity]],
        *,
        platform: str,
    ) -> Callable[[], None]:
        """Create entities on discovery when Docker monitoring is enabled."""
        if not self._enabled:
            return lambda: None
        return super().async_register_platform(
            coordinator=coordinator,
            async_add_entities=async_add_entities,
            create_entities=create_entities,
            platform=platform,
        )
