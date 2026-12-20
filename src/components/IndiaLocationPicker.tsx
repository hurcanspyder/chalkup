"use client";

import {
  getIndianCitiesForState,
  INDIAN_CITIES_BY_STATE,
  INDIAN_STATES,
} from "@/lib/india-locations";

const ONLINE_LOCATION_VALUE = "__online__";
const SAVED_LOCATION_VALUE = "__saved__";

export function IndiaLocationPicker({
  idPrefix,
  city,
  state,
  onChange,
  required = true,
  allowOnline = false,
}: {
  idPrefix: string;
  city: string;
  state: string;
  onChange: (city: string, state: string) => void;
  required?: boolean;
  allowOnline?: boolean;
}) {
  const cities = getIndianCitiesForState(state);
  const isOnline = city.trim().toLocaleLowerCase() === "online";
  const selectedCity = cities.find(
    (candidate) => candidate.toLocaleLowerCase() === city.trim().toLocaleLowerCase()
  );
  const isSavedLocation = Boolean(city && !isOnline && !selectedCity);
  const cityValue = isOnline && allowOnline
    ? ONLINE_LOCATION_VALUE
    : selectedCity ?? (isSavedLocation ? SAVED_LOCATION_VALUE : "");

  function changeState(nextState: string) {
    const cityRemainsValid =
      INDIAN_CITIES_BY_STATE[nextState]?.some(
        (candidate) => candidate.toLocaleLowerCase() === city.trim().toLocaleLowerCase()
      ) ?? false;
    onChange(cityRemainsValid ? city : "", nextState);
  }

  function changeCity(value: string) {
    if (value === ONLINE_LOCATION_VALUE) {
      onChange("Online", "");
    } else if (value === SAVED_LOCATION_VALUE) {
      onChange(city, state);
    } else {
      onChange(value, state);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div>
        <label
          htmlFor={`${idPrefix}-state`}
          className="block text-sm font-semibold text-[#191D1F]"
        >
          State / Union Territory{required && !isOnline ? " *" : ""}
        </label>
        <select
          id={`${idPrefix}-state`}
          value={state}
          required={required && !isOnline}
          onChange={(event) => changeState(event.target.value)}
          className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none"
        >
          <option value="">Select a state or UT</option>
          {state && !INDIAN_STATES.includes(state) && (
            <option value={state}>Saved state: {state}</option>
          )}
          {INDIAN_STATES.map((stateName) => (
            <option key={stateName} value={stateName}>
              {stateName}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor={`${idPrefix}-city`}
          className="block text-sm font-semibold text-[#191D1F]"
        >
          City{required && !isOnline ? " *" : ""}
        </label>
        <select
          id={`${idPrefix}-city`}
          value={cityValue}
          required={required && !isOnline}
          disabled={!state && !isOnline}
          onChange={(event) => changeCity(event.target.value)}
          className="mt-1.5 w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
        >
          <option value="">Choose a state first</option>
          {allowOnline && <option value={ONLINE_LOCATION_VALUE}>Online only</option>}
          {isSavedLocation && (
            <option value={SAVED_LOCATION_VALUE}>
              Saved location: {city}
              {state ? `, ${state}` : ""}
            </option>
          )}
          {cities.map((cityName) => (
            <option key={cityName} value={cityName}>
              {cityName}
            </option>
          ))}
        </select>
        {isSavedLocation && (
          <p className="mt-1 text-xs text-amber-800">
            This saved location is not in the city list. Choose a listed city to update it.
          </p>
        )}
      </div>
    </div>
  );
}
