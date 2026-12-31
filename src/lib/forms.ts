export type AddressField = "mail" | "name" | "street" | "city" | "state" | "zip";
export type AddressForm = Partial<Record<AddressField, string>>;
export type NoteField = "topic" | "who" | "mail" | "text";
export type NoteForm = Partial<Record<NoteField, string>>;
export type Errors<K extends string> = Partial<Record<K, string>>;

export const ADDRESS_FIELDS: readonly {
  id: AddressField;
  label: string;
  type: "email" | "text";
  inputMode: "email" | "text" | "numeric";
  autoComplete: string;
  wide: boolean;
  missing: string;
}[] = [
  { id: "mail", label: "Email", type: "email", inputMode: "email", autoComplete: "email", wide: true, missing: "Please add your email, so we can send the order details." },
  { id: "name", label: "Full name", type: "text", inputMode: "text", autoComplete: "name", wide: true, missing: "Please add the name for the parcel." },
  { id: "street", label: "Street and apartment", type: "text", inputMode: "text", autoComplete: "street-address", wide: true, missing: "Please add the street, so the parcel can find you." },
  { id: "city", label: "City", type: "text", inputMode: "text", autoComplete: "address-level2", wide: true, missing: "Please add the city." },
  { id: "state", label: "State", type: "text", inputMode: "text", autoComplete: "address-level1", wide: false, missing: "Please add the state." },
  { id: "zip", label: "ZIP code", type: "text", inputMode: "numeric", autoComplete: "postal-code", wide: false, missing: "Please add the ZIP code." },
];

export const TOPICS = [
  { id: "order", label: "An order" },
  { id: "design", label: "My design" },
  { id: "size", label: "Sizes" },
  { id: "other", label: "Something else" },
] as const;
export type Topic = (typeof TOPICS)[number]["id"];

/** Longest answer kept for each field. */
export const LIMITS = { mail: 254, name: 120, street: 200, city: 100, state: 60, zip: 10, who: 120, text: 4000 } as const;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UNFINISHED = "This email looks unfinished. It should end like name@example.com.";
const said = (v: string | undefined) => (v ?? "").trim();

export function checkAddress(form: AddressForm): Errors<AddressField> {
  const out: Errors<AddressField> = {};
  for (const f of ADDRESS_FIELDS) {
    const v = said(form[f.id]);
    if (!v) out[f.id] = f.missing;
    else if (v.length > LIMITS[f.id]) out[f.id] = `Please keep this under ${LIMITS[f.id]} characters.`;
    else if (f.id === "mail" && !EMAIL.test(v)) out.mail = UNFINISHED;
    else if (f.id === "zip" && !/^\d{5}(-\d{4})?$/.test(v)) out.zip = "A ZIP code has five digits.";
  }
  return out;
}

export function checkNote(form: NoteForm): Errors<NoteField> {
  const out: Errors<NoteField> = {};
  if (!TOPICS.some((t) => t.id === form.topic)) out.topic = "Please choose what it is about.";
  if (!said(form.who)) out.who = "Please add your name, so we know who to answer.";
  else if (said(form.who).length > LIMITS.who) out.who = `Please keep this under ${LIMITS.who} characters.`;
  if (!said(form.mail)) out.mail = "Please add your email, so we can answer you.";
  else if (!EMAIL.test(said(form.mail)) || said(form.mail).length > LIMITS.mail) out.mail = UNFINISHED;
  if (!said(form.text)) out.text = "Please write your message. One sentence is enough.";
  else if (said(form.text).length > LIMITS.text) out.text = `Please keep your message under ${LIMITS.text} characters.`;
  return out;
}
