import { useState } from "react";
import {
  Button,
  Input,
  Stack,
  Card,
  ModalService,
  type ModalContentProps,
} from "./ui";

function EditName({
  payload,
  ok,
  cancel,
}: ModalContentProps<{ name: string }, string>) {
  const [name, setName] = useState(payload.name);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (name.trim()) ok(name.trim());
      }}
    >
      <Stack>
        <Input
          label="نام"
          autoFocus
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <Stack horizontal>
          <Button type="submit" disabled={!name.trim()}>
            ذخیره
          </Button>
          <Button variant="outline" onClick={cancel}>
            لغو
          </Button>
        </Stack>
      </Stack>
    </form>
  );
}

export function ModalServiceExample() {
  const [name, setName] = useState("روزین");
  const [message, setMessage] = useState("");
  async function confirm() {
    const result = await ModalService.open(
      "تأیید نام",
      `نام «${name}» تأیید شود؟`,
      name,
      { size: "sm", dismissible: true },
    );
    setMessage(result.ok ? `نام تأیید شد — ${result.data}` : "تأیید لغو شد.");
  }
  async function edit() {
    const result = await ModalService.open(
      "ویرایش نام",
      EditName,
      { name },
      { size: "sm" },
    );
    if (result.ok) setName(result.data);
    setMessage(result.ok ? `نام ذخیره شد — ${result.data}` : "ویرایش لغو شد.");
  }
  return (
    <Card>
      <Stack>
        <h2>ModalService</h2>
        <Stack horizontal>
          <Button onClick={confirm}>پیام متنی</Button>
          <Button variant="outline" onClick={edit}>
            فرم پویا
          </Button>
        </Stack>
        <p role="status">{message || `نام فعلی — ${name}`}</p>
      </Stack>
    </Card>
  );
}
