"""
Monitoring option definitions for the Unraid integration.

A monitoring option turns one resource category on or off (ADR 0006). Each
option has one definition here: its option key, its default, and the entity
records that setup removes while it is off. Setup, the system coordinator,
the options flow and the platforms read these definitions.

This module must not import ``cleanup`` or ``coordinator``: both import it.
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
from .docker_entities import (
    is_container_update_resource_id,
    is_docker_monitoring_resource_id,
)
from .vm_entities import is_vm_resource_id

if TYPE_CHECKING:
    from collections.abc import Callable, Mapping

# Static resource ids that start with "network_" (and must not be cleaned up)
STATIC_NETWORK_RESOURCE_IDS: Final[frozenset[str]] = frozenset({"network_access"})

# Network-metrics throughput sensors use resource_id = "network_{name}_{rx|tx}".
NETWORK_METRICS_RESOURCE_ID_RE: Final = re.compile(r"^network_(?P<name>.+?)_(?:rx|tx)$")

# Network-interface state/speed/ip entities use "network_{name}_{link|speed|ip}".
# This pattern distinguishes them from the static "network_access" sensor.
NETWORK_INTERFACE_RESOURCE_ID_RE: Final = re.compile(
    r"^network_(?P<name>.+?)_(?:link|speed|ip)$"
)


def is_ups_resource_id(resource_id: str, platform: str | None = None) -> bool:
    """Recognize resource IDs used by UPS entities (``ups_<id>_<kind>``)."""
    del platform  # UPS resource IDs are the same on each platform.
    return resource_id.startswith("ups_")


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


# The average over all system temperature sensors.
TEMPERATURE_AVERAGE_RESOURCE_ID: Final = "temperature_average"


def is_system_temperature_resource_id(
    resource_id: str, platform: str | None = None
) -> bool:
    """
    Recognize system temperature sensor resource IDs.

    Matches ``temp_<sensor id>`` and ``temperature_average``. The CPU package
    temperature (``cpu_temp``) and disk temperatures (``disk_<id>_temp``) are
    not system temperature sensors.
    """
    if platform not in (None, "sensor"):
        return False
    return resource_id == TEMPERATURE_AVERAGE_RESOURCE_ID or resource_id.startswith(
        "temp_"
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
    # None when setup removes nothing for the option (a platform skips it).
    cleanup: DisabledEntityCleanup | None = None

    def is_enabled(self, options: Mapping[str, Any]) -> bool:
        """Return whether the option is on in config entry *options*."""
        return bool(options.get(self.key, self.default))


DOCKER_MONITORING: Final = MonitoringOption(
    key=CONF_ENABLE_DOCKER_MONITORING,
    default=DEFAULT_ENABLE_DOCKER_MONITORING,
    cleanup=DisabledEntityCleanup(
        resource_label="Docker",
        matches=is_docker_monitoring_resource_id,
        manual_filter_hint="container name",
    ),
)

CONTAINER_UPDATES: Final = MonitoringOption(
    key=CONF_ENABLE_CONTAINER_UPDATES,
    default=DEFAULT_ENABLE_CONTAINER_UPDATES,
    cleanup=DisabledEntityCleanup(
        resource_label="container update",
        matches=is_container_update_resource_id,
        manual_filter_hint="container name",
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
