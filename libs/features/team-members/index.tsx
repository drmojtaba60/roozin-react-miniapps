import { useState } from "react";
import { Users } from "lucide-react";
import { Modal } from "../../shared/ui/overlays";
import { Rail } from "../../shared/ui/Rail";
import { members, type Member } from "./members";
import { Portrait } from "./Portrait";
export function TeamMembers({
  items = members,
}: {
  items?: readonly Member[];
}) {
  const [selected, open] = useState<Member>();
  return (
    <>
      <Rail
        compact
        title="اعضای تیم"
        icon={<Users />}
        items={items}
        render={(p) => (
          <button type="button" onClick={() => open(p)}>
            <Portrait person={p} />
            <strong>{p.name}</strong>
            <small>{p.role}</small>
          </button>
        )}
      />
      {selected && (
        <Modal title={selected.name} close={() => open(undefined)}>
          <Portrait person={selected} />
          <h3>{selected.role}</h3>
          <p>{selected.bio}</p>
        </Modal>
      )}
    </>
  );
}
