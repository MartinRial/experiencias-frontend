import { useEffect, useState } from "react";

export function hasAvailableSpots(exp) {
  return exp.isAvailable && exp.availableSpots > 0 && !exp.isExpired && Date.parse(exp.date) > Date.now();
}

// Cuando vence la próxima experiencia, actualizar tarjetas y estadísticas sin pedir datos.
export function useAvailability(list) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    let next = Infinity;
    for (const exp of list) {
      const date = Date.parse(exp.date);
      if (date > now && !exp.isExpired) next = Math.min(next, date);
    }
    if (next === Infinity) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.min(next - Date.now(), 2147483647));
    return () => clearTimeout(timer);
  }, [list, now]);

  const current = Date.now();
  return list.map(exp => {
    if (!exp.isExpired && Date.parse(exp.date) <= current) {
      return { ...exp, isExpired: true, availableSpots: 0, isAvailable: false };
    }
    return exp;
  });
}
