import { useState } from "react";
import { Field, InputOTP } from "amo-ui";

export default function OTPDemo() {
  const [code, setCode] = useState("");
  const [state, setState] = useState<"idle" | "ok" | "bad">("idle");
  return (
    <div style={{ display: "grid", gap: 24 }}>
      <Field
        label="Verification code"
        hint={state === "ok" ? "Verified." : "Try 424242. Paste works too."}
        error={state === "bad" ? "That code didn't match. Check the message and try again." : undefined}
      >
        <InputOTP
          value={code}
          groups={[3, 3]}
          onChange={(v) => { setCode(v); if (v.length < 6) setState("idle"); }}
          onComplete={(v) => setState(v === "424242" ? "ok" : "bad")}
        />
      </Field>
      <Field label="PIN" hint="Masked, four digits">
        <InputOTP length={4} masked />
      </Field>
      <Field label="Invite code" hint="Letters and digits">
        <InputOTP length={5} pattern="alphanumeric" />
      </Field>
    </div>
  );
}
