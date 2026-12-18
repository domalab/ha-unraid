---
status: accepted
---

# Stop the queries when a monitoring option is off

A monitoring option controls one resource category, for example Docker, container updates, VMs, UPS, network interfaces, or system temperatures.
When the option is off, the integration does not request data for the category and does not keep entities for it.
This rule applies to per-resource entities.
It also applies to server-level entities that use the category data, for example Docker totals and the **Update all containers** button.
The option also stops the subscriptions for the category, for example container statistics.

At first, the Docker, container update, and VM options removed only entities.
The queries continued, so these options did not decrease the load on the Unraid server.
A user who turns off a category usually wants less load on the server, and fewer entities is a secondary result.

## Considered options

- Keep the server-level summary entities and continue the queries for them. We rejected this option because the queries are the cost.
- Add one low-power mode that turns off many categories. We rejected this option because separate options show what each category costs.
- Let users change the poll intervals. We rejected this option because Home Assistant guidelines do not let users configure poll intervals.

## Consequences

When a user turns off Docker monitoring, the Docker totals and the server-level Docker buttons are removed.
The changelog and the option descriptions tell users this.
Dashboard cards show an empty state that tells users the option can be off.
The integration adds a new option only when measurements show that the category causes a large part of the server load.

## Related files

- [options flow](../../custom_components/unraid/config_flow.py)
- [optional queries](../../custom_components/unraid/coordinator.py)
- [subscriptions](../../custom_components/unraid/websocket.py)
- [monitoring option definitions](../../custom_components/unraid/monitoring.py)
- [option cleanup](../../custom_components/unraid/cleanup.py)
- [inventory cleanup policy](0004-optional-inventory-and-cleanup.md)
