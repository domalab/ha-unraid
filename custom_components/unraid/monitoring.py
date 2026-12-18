"""
Monitoring option definitions for the Unraid integration.

A monitoring option turns one resource category on or off (ADR 0006). Each
option has one definition here: its option key, its default, and the entity
records that setup removes while it is off. Setup, the system coordinator,
the options flow and the platforms read these definitions.

This module is the one home for resource-ID matchers and server-level
resource IDs of monitoring options. The entity-kind modules
(``docker_entities``, ``vm_entities``) only build per-resource IDs and match
one kind; the category matchers combine them here. Platforms import the
server-level resource ID constants from here.

Import rule: this module may import ``const`` and the entity-kind modules.
It must not import ``cleanup``, ``coordinator`` or a platform: they import it.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import TYPE_CHECKING, Any, Final

from .const import (
    CONF_ENABLE_CONTAINER_UPDATES,
    CONF_ENABLE_DOCKER_MONITORING,
    CONF_ENABLE_NETWORK_MONITORING,
    CONF_ENABLE_SYSTEM_TEMPERATURE_MONITORING,
    CONF_ENABLE_UPS_MONITORING,
    CONF_ENABLE_VM_MONITORING,
    DEFAULT_ENABLE_CONTAINER_UPDATES,
    DEFAULT_ENABLE_DOCKER_MONITORING,
    DEFAULT_ENABLE_NETWORK_MONITORING,
    DEFAULT_ENABLE_SYSTEM_TEMPERATURE_MONITORING,
    DEFAULT_ENABLE_UPS_MONITORING,
    DEFAULT_ENABLE_VM_MONITORING,
)
from .docker_entities import DockerEntityKind
from .vm_entities import VmEntityKind

if TYPE_CHECKING:
    from collections.abc import Callable, Mapping

# --- Server-level resource IDs ---------------------------------------------

DOCKER_TOTAL_CPU_RESOURCE_ID: Final = "docker_total_cpu"
DOCKER_TOTAL_MEMORY_PCT_RESOURCE_ID: Final = "docker_total_memory_pct"
DOCKER_TOTAL_MEMORY_BYTES_RESOURCE_ID: Final = "docker_total_memory_bytes"
CONTAINER_UPDATES_COUNT_RESOURCE_ID: Final = "container_updates_count"
UPDATE_ALL_CONTAINERS_RESOURCE_ID: Final = "update_all_containers"
CHECK_CONTAINER_UPDATES_RESOURCE_ID: Final = "check_container_updates"
# The average over all system temperature sensors.
TEMPERATURE_AVERAGE_RESOURCE_ID: Final = "temperature_average"

# --- Docker ----------------------------------------------------------------

# Server-level container update entities (platform, resource ID). They exist
# only while Docker monitoring and container updates are on (ADR 0006).
SERVER_CONTAINER_UPDATE_RESOURCE_IDS: Final[frozenset[tuple[str, str]]] = frozenset(
    {
        ("sensor", CONTAINER_UPDATES_COUNT_RESOURCE_ID),
        ("button", UPDATE_ALL_CONTAINERS_RESOURCE_ID),
        ("button", CHECK_CONTAINER_UPDATES_RESOURCE_ID),
    }
)

# Server-level Docker entities (platform, resource ID). They exist only while
# Docker monitoring is on (ADR 0006).
SERVER_DOCKER_RESOURCE_IDS: Final[frozenset[tuple[str, str]]] = (
    frozenset(
        {
            ("sensor", DOCKER_TOTAL_CPU_RESOURCE_ID),
            ("sensor", DOCKER_TOTAL_MEMORY_PCT_RESOURCE_ID),
            ("sensor", DOCKER_TOTAL_MEMORY_BYTES_RESOURCE_ID),
        }
    )
    | SERVER_CONTAINER_UPDATE_RESOURCE_IDS
)


def is_docker_resource_id(resource_id: str, platform: str | None = None) -> bool:
    """Recognize per-container Docker resource IDs, not server-level ones."""
    return any(kind.matches(resource_id, platform) for kind in DockerEntityKind)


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


# --- VM --------------------------------------------------------------------


def is_vm_resource_id(resource_id: str, platform: str | None = None) -> bool:
    """Recognize only resource IDs used by per-VM entities."""
    return any(kind.matches(resource_id, platform) for kind in VmEntityKind)


# --- UPS -------------------------------------------------------------------


def is_ups_resource_id(resource_id: str, platform: str | None = None) -> bool:
    """Recognize resource IDs used by UPS entities (``ups_<id>_<kind>``)."""
    del platform  # UPS resource IDs are the same on each platform.
    return resource_id.startswith("ups_")


# --- Network ---------------------------------------------------------------

# Static resource ids that start with "network_" (and must not be cleaned up)
STATIC_NETWORK_RESOURCE_IDS: Final[frozenset[str]] = frozenset({"network_access"})

# Network-metrics throughput sensors use resource_id = "network_{name}_{rx|tx}".
NETWORK_METRICS_RESOURCE_ID_RE: Final = re.compile(r"^network_(?P<name>.+?)_(?:rx|tx)$")

# Network-interface state/speed/ip entities use "network_{name}_{link|speed|ip}".
# This pattern distinguishes them from the static "network_access" sensor.
NETWORK_INTERFACE_RESOURCE_ID_RE: Final = re.compile(
    r"^network_(?P<name>.+?)_(?:link|speed|ip)$"
)


def is_network_resource_id(resource_id: str, platform: str | None = None) -> bool:
    """
    Recognize per-interface network resource IDs.

    Matches ``network_<iface>_<rx|tx>`` (metrics) and
    ``network_<iface>_<link|speed|ip>`` (interface details), but never the
    static server-level network entities such as ``network_access``.
    """
    del platform  # Network resource IDs are the same on each platform.
    return (
        resource_id.startswith("network_")
        and resource_id not in STATIC_NETWORK_RESOURCE_IDS
        and bool(
            NETWORK_METRICS_RESOURCE_ID_RE.match(resource_id)
            or NETWORK_INTERFACE_RESOURCE_ID_RE.match(resource_id)
        )
    )


# --- System temperature ----------------------------------------------------

# Per-sensor system temperature sensors use resource_id = "temp_{sensor id}".
SYSTEM_TEMPERATURE_RESOURCE_ID_RE: Final = re.compile(r"^temp_(?P<sensor_id>.+)$")


def system_temperature_resource_id(sensor_id: str) -> str:
    """Build the resource ID of one system temperature sensor."""
    return f"temp_{sensor_id}"


def is_system_temperature_resource_id(resource_id: str, platform: str | None) -> bool:
    """
    Recognize system temperature sensor resource IDs (sensor domain only).

    Matches ``temp_<sensor id>`` and ``temperature_average``. The CPU package
    temperature (``cpu_temp``) and disk temperatures (``disk_<id>_temp``) are
    not system temperature sensors.
    """
    if platform != "sensor":
        return False
    return resource_id == TEMPERATURE_AVERAGE_RESOURCE_ID or bool(
        SYSTEM_TEMPERATURE_RESOURCE_ID_RE.fullmatch(resource_id)
    )


@dataclass(frozen=True, slots=True, kw_only=True)
class DisabledEntityCleanup:
    """
    The entity records that setup removes while a monitoring option is off.

    ``matches`` receives the resource ID (the unique ID without the server
    identity prefix) and the record's entity domain.
    """

    resource_label: str
    matches: Callable[[str, str | None], bool]
    manual_filter_hint: str


@dataclass(frozen=True, slots=True, kw_only=True)
class MonitoringOption:
    """One monitoring option: option key, default and setup cleanup."""

    key: str
    default: bool
    cleanup: DisabledEntityCleanup

    def is_enabled(self, options: Mapping[str, Any]) -> bool:
        """Return whether the option is on in config entry *options*."""
        return bool(options.get(self.key, self.default))


DOCKER_MONITORING: Final = MonitoringOption(
    key=CONF_ENABLE_DOCKER_MONITORING,
    default=DEFAULT_ENABLE_DOCKER_MONITORING,
    cleanup=DisabledEntityCleanup(
        resource_label="Docker",
        matches=is_docker_monitoring_resource_id,
        manual_filter_hint='each of "container" and "Docker"',
    ),
)

CONTAINER_UPDATES: Final = MonitoringOption(
    key=CONF_ENABLE_CONTAINER_UPDATES,
    default=DEFAULT_ENABLE_CONTAINER_UPDATES,
    cleanup=DisabledEntityCleanup(
        resource_label="container update",
        matches=is_container_update_resource_id,
        manual_filter_hint='"update"',
    ),
)

VM_MONITORING: Final = MonitoringOption(
    key=CONF_ENABLE_VM_MONITORING,
    default=DEFAULT_ENABLE_VM_MONITORING,
    cleanup=DisabledEntityCleanup(
        resource_label="per-VM",
        matches=is_vm_resource_id,
        manual_filter_hint="VM name",
    ),
)

UPS_MONITORING: Final = MonitoringOption(
    key=CONF_ENABLE_UPS_MONITORING,
    default=DEFAULT_ENABLE_UPS_MONITORING,
    cleanup=DisabledEntityCleanup(
        resource_label="UPS",
        matches=is_ups_resource_id,
        manual_filter_hint="UPS",
    ),
)

NETWORK_MONITORING: Final = MonitoringOption(
    key=CONF_ENABLE_NETWORK_MONITORING,
    default=DEFAULT_ENABLE_NETWORK_MONITORING,
    cleanup=DisabledEntityCleanup(
        resource_label="network",
        matches=is_network_resource_id,
        manual_filter_hint="network interface name",
    ),
)

SYSTEM_TEMPERATURE_MONITORING: Final = MonitoringOption(
    key=CONF_ENABLE_SYSTEM_TEMPERATURE_MONITORING,
    default=DEFAULT_ENABLE_SYSTEM_TEMPERATURE_MONITORING,
    cleanup=DisabledEntityCleanup(
        resource_label="system temperature",
        matches=is_system_temperature_resource_id,
        manual_filter_hint="temperature sensor name",
    ),
)

# Every monitoring option, in options-flow order. Setup saves each default,
# and removes the disabled records of each option in this order.
MONITORING_OPTIONS: Final[tuple[MonitoringOption, ...]] = (
    DOCKER_MONITORING,
    CONTAINER_UPDATES,
    VM_MONITORING,
    UPS_MONITORING,
    NETWORK_MONITORING,
    SYSTEM_TEMPERATURE_MONITORING,
)
