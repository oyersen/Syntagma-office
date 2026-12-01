// Stable presentation-only identity; no authorization semantics.
export function departmentTone(name){let h=0;for(const c of String(name??'').trim().normalize('NFC').toLocaleLowerCase('tr'))h=(Math.imul(h,31)+c.codePointAt(0))>>>0;return String(h%6);}
