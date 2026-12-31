"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Field } from "@/components/ui/field";
import { MIN_PASSWORD } from "@/lib/orders";
import { post } from "@/shop/send";
import { LOST } from "./header";

type Input = { id: string; label: string; type?: "text" | "email" | "password"; autoComplete: string };

/** A short form that sends its fields as JSON and shows what the server says beside them. */
function ShortForm({ to, inputs, button, done, children }: { to: string; inputs: Input[]; button: string; done: () => void; children?: ReactNode }) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failed, setFailed] = useState("");
  const [busy, setBusy] = useState(false);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const empty = Object.fromEntries(inputs.filter((i) => !(values[i.id] ?? "").trim()).map((i) => [i.id, "Please fill this in."]));
    setErrors(empty);
    setFailed("");
    if (Object.keys(empty).length) return document.getElementById(`admin-${Object.keys(empty)[0]}`)?.focus();
    setBusy(true);
    const answer = await post(to, { code: "", ...values }, LOST);
    setBusy(false);
    if (answer.ok) return done();
    setErrors(answer.fields ?? {});
    setFailed(answer.error);
  };

  return (
    <form noValidate onSubmit={send} className="mt-8 grid max-w-md gap-5" aria-busy={busy}>
      {failed && (
        <p role="alert" className="po-alert m-0!">
          {failed}
        </p>
      )}
      {inputs.map((i) => (
        <Field
          key={i.id}
          id={`admin-${i.id}`}
          label={i.label}
          type={i.type}
          autoComplete={i.autoComplete}
          value={values[i.id] ?? ""}
          error={errors[i.id]}
          onChange={(v) => {
            setValues({ ...values, [i.id]: v });
            setErrors(Object.fromEntries(Object.entries(errors).filter(([k]) => k !== i.id)));
          }}
          onLeave={() => undefined}
        />
      ))}
      {children}
      <button type="submit" className="tc-buy" disabled={busy}>
        {busy ? "One moment" : button}
      </button>
    </form>
  );
}

// A full load, so the header and every page are built again for the signed-in admin.
// eslint-disable-next-line @next/next/no-location-assign-relative-destination
const toOrders = () => window.location.assign("/admin/orders");
const EMAIL: Input = { id: "email", label: "Email", type: "email", autoComplete: "username" };

export function SignInForm() {
  return (
    <>
      <h1 className="hm-h2">Admin sign in</h1>
      <p className="hm-p">For the owner of the shop. Customers order without an account.</p>
      <ShortForm to="/api/admin/sign-in" button="Sign in" done={toOrders} inputs={[EMAIL, { id: "password", label: "Password", type: "password", autoComplete: "current-password" }]} />
    </>
  );
}

export function SetupForm({ rule }: { rule: "open" | "code" | "closed" }) {
  return (
    <>
      <h1 className="hm-h2">Make the admin account</h1>
      {rule === "closed" ? (
        <p className="hm-p">This page is closed. In Hostinger, add an environment variable named ADMIN_SETUP_CODE with a long code only you know, then open this page again.</p>
      ) : (
        <>
          <p className="hm-p">This works once. The account sees every order and message, and changes prices and stock.</p>
          <ShortForm
            to="/api/admin/setup"
            button="Make the account"
            done={toOrders}
            inputs={[
              { id: "name", label: "Your name", autoComplete: "name" },
              EMAIL,
              { id: "password", label: `Password, at least ${MIN_PASSWORD} characters`, type: "password", autoComplete: "new-password" },
              ...(rule === "code" ? [{ id: "code", label: "Setup code from Hostinger", type: "password" as const, autoComplete: "off" }] : []),
            ]}
          />
        </>
      )}
    </>
  );
}

export function PasswordForm({ name, email }: { name: string; email: string }) {
  const [changed, setChanged] = useState(0);
  return (
    <>
      <h1 className="hm-h2">Your account</h1>
      <p className="hm-p">
        {name}, {email}. Changing the password signs out every other device.
      </p>
      {changed > 0 && (
        <p role="status" className="mt-6 max-w-md bg-paper p-4">
          Your password is changed.
        </p>
      )}
      <ShortForm
        key={changed}
        to="/api/admin/password"
        button="Change the password"
        done={() => setChanged(changed + 1)}
        inputs={[
          { id: "current", label: "Current password", type: "password", autoComplete: "current-password" },
          { id: "next", label: `New password, at least ${MIN_PASSWORD} characters`, type: "password", autoComplete: "new-password" },
        ]}
      />
    </>
  );
}
