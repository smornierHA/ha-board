"""A local helper configured from a Renault battery sensor, never from credentials."""

try:
    import probatio as vol
except ImportError:
    import voluptuous as vol

from homeassistant import config_entries
from homeassistant.core import callback
from homeassistant.helpers import selector

from .const import DOMAIN, resolve
from .edition import MAISON


def _schema(values, *, new, choices=None):
    fields = {}
    if new:
        fields[vol.Required("battery")] = selector.EntitySelector(
            selector.EntitySelectorConfig(filter={"domain": "sensor", "integration": "renault"})
        )
    for key, default, low, high in (
        ("capacity_kwh", None, 1, 300),
        ("efficiency_percent", 75, 1, 100),
        ("target_soc", 80, 1, 100),
        ("max_input_kw", 22, 0.1, 500),
    ):
        value = values.get(key, default)
        marker = vol.Required(key) if value is None else vol.Required(key, default=value)
        kind = int if key == "target_soc" else float
        fields[marker] = vol.All(vol.Coerce(kind), vol.Range(min=low, max=high))
    for key, validator in (
        ("price", vol.All(vol.Coerce(float), vol.Range(min=0, max=20))),
        ("since", selector.DateSelector()),
    ):
        marker = (vol.Optional(key, description={"suggested_value": values[key]})
                  if key in values else vol.Optional(key))
        fields[marker] = validator
    if choices is not None:
        selected = [u for u in values.get("readers", []) if u in {c["value"] for c in choices}]
        fields[vol.Optional("readers", default=selected)] = selector.SelectSelector(
            selector.SelectSelectorConfig(options=choices, multiple=True))
    return vol.Schema(fields)


def _valid(values):
    return ("price" in values) == ("since" in values)


class ConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    VERSION = 1

    async def async_step_user(self, user_input=None):
        errors = {}
        if user_input is not None:
            try:
                identifier, _ = resolve(self.hass, user_input["battery"])
            except ValueError:
                errors["base"] = "missing_sensors"
            else:
                if _valid(user_input):
                    await self.async_set_unique_id(identifier)
                    self._abort_if_unique_id_configured()
                    options = {k: v for k, v in user_input.items() if k != "battery"}
                    return self.async_create_entry(
                        title="Maison EV", data={"anchor": identifier}, options=options)
                errors["base"] = "price_date"
        return self.async_show_form(
            step_id="user", data_schema=_schema(user_input or {}, new=True), errors=errors)

    @staticmethod
    @callback
    def async_get_options_flow(config_entry):
        return OptionsFlow()


class OptionsFlow(config_entries.OptionsFlow):
    async def async_step_init(self, user_input=None):
        errors = {}
        choices = None
        if MAISON:
            choices = [{"value": user.id, "label": user.name or user.id}
                       for user in await self.hass.auth.async_get_users()
                       if user.is_active and not user.system_generated and not user.is_admin]
        if user_input is not None:
            if _valid(user_input):
                return self.async_create_entry(title="", data=user_input)
            errors["base"] = "price_date"
        return self.async_show_form(
            step_id="init", data_schema=_schema(user_input or self.config_entry.options, new=False, choices=choices),
            errors=errors)
