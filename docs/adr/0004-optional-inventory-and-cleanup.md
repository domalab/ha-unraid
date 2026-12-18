# Require successful resource observations before removing entities

The integration keeps the last successful result when a query for an optional inventory fails.
This applies to containers, VMs, UPS devices, network resources, plugin operations, and shares.
A successful query with an empty result can replace the result in the cache.
The integration also records whether each query succeeds.

The cleanup process removes only known dynamic entities of the config entry.
It removes an entity after three applicable observations that do not contain the resource.
Failed queries do not count.
A missing temperature value does not show that the server no longer has the temperature sensor.
Shares exist only while the array is started.
When the array state is known and is not started, an observation without shares does not count.
This observation also resets the counter of each share.

For Docker and VMs, cleanup counts each successful inventory observation once.
Results from the cache, failed requests, and storage updates alone do not increase the counter.
A successful inventory query that shows the resource resets its counter, also during a storage failure.
Cleanup does not remove entities when either coordinator has failed.
A container or VM with the same name can recover its removed entities without a reload.
For disks and shares, cleanup counts each storage snapshot only once.
Cleanup also runs after each system refresh, and a system refresh does not supply new storage data.
For other resource types, cleanup counts each applicable cleanup pass.

The delay keeps entity settings during temporary outages.
The integration can show old data until a query succeeds.

Disabling any of these options causes option-driven cleanup:

- **Enable Docker container monitoring**
- **Enable container update sensors**
- **Enable virtual machine monitoring**
- **Enable UPS monitoring**
- **Enable network monitoring**
- **Enable system temperature monitoring**

Option-driven cleanup is separate from inventory reconciliation and does not create absence evidence.
Exceptions apply to UPS devices and network resources. When **Enable UPS monitoring** is disabled, the integration does not send the UPS query, and the UPS inventory is a successful empty result.
When **Enable network monitoring** is disabled, the integration sends neither per-interface network query, and both network inventories (metrics and interface details) are successful empty results.
These results do not remove entities, because setup cleanup already removed all UPS or per-interface network entities for the server.
Static server-level network entities, such as `network_access`, are not per-interface resources and stay.

## Related files

- [optional queries and caches](../../custom_components/unraid/coordinator.py)
- [cleanup policy](../../custom_components/unraid/cleanup.py)
- [listener registration](../../custom_components/unraid/__init__.py)
- [cleanup tests](../../tests/test_cleanup.py)
- [monitoring options stop queries](0006-monitoring-options-stop-queries.md)
