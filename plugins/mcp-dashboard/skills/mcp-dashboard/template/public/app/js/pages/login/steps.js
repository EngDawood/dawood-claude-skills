import { api } from "../../api.js";
import { button, field, input } from "../../ui.js";
import { showStep } from "./show-step.js";

export function emailStep(flow, address = "") {
  const email = input({ type: "email", name: "email", autocomplete: "email", required: true, value: address });
  showStep(flow, {
    title: flow.session.title,
    text: "Log in with a one-time code sent to your email.",
    control: field("Email", email),
    label: "Email me a code",
    submit: async () => codeStep(flow, (await api("/auth/email", "POST", { email: email.value })).id, email.value),
    other: button("Use the admin token instead", () => tokenStep(flow), "ghost wide"),
  });
}

function codeStep(flow, id, address) {
  const props = { name: "code", inputMode: "numeric", autocomplete: "one-time-code", maxLength: 11 };
  const code = input({ ...props, placeholder: "8 digits", className: "otp", required: true });
  code.addEventListener("input", () => {
    if (code.value.replace(/\D/g, "").length === 8) code.form.requestSubmit();
  });
  showStep(flow, {
    title: "Check your email",
    text: `If ${address} can log in here, a code is on its way. It works for 10 minutes, in this browser only.`,
    control: field("Code", code),
    label: "Log in",
    submit: () => api("/auth/verify", "POST", { id, code: code.value }).then(flow.done),
    other: button("Use another address or send again", () => emailStep(flow, address), "ghost wide"),
  });
}

export function tokenStep(flow) {
  const token = input({ type: "password", name: "token", autocomplete: "current-password", required: true });
  showStep(flow, {
    title: flow.session.title,
    text: "Log in with the worker's ADMIN_TOKEN secret.",
    control: field("Admin token", token),
    label: "Log in",
    submit: () => api("/auth/token", "POST", { token: token.value }).then(flow.done),
    other: flow.session.emailLogin && button("Use email instead", () => emailStep(flow), "ghost wide"),
  });
}
