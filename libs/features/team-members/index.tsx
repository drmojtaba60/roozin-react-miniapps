import { useState } from "react";
import { Users } from "lucide-react";
import { Modal } from "../../shared/ui/overlays";
import { Rail } from "../../shared/ui/Rail";
import { members, type Member } from "./members";
function Portrait({ person: p }: { person: Member }) {
  const { bg, hair, skin, shirt, style } = p;
  return (
    <svg className="rr-portrait" viewBox="0 0 100 100" aria-hidden>
      <rect width="100" height="100" fill={bg} />
      {style % 2 === 0 && (
        <rect x="21" y="13" width="58" height="69" rx="28" fill={hair} />
      )}
      <path d="M7 105Q11 73 43 72H57Q89 73 93 105" fill={shirt} />
      <path d="M42 59V76Q50 85 58 76V59" fill={skin} />
      <rect x="27" y="17" width="46" height="52" rx="22" fill={skin} />
      <path
        fill={hair}
        d={
          [
            "M25 51Q16 10 50 10Q82 10 75 54L62 30Q44 41 25 40",
            "M27 48Q13 24 33 17Q48 3 71 16L78 11Q82 32 64 32L35 30Z",
            "M24 50Q17 8 52 11Q83 12 74 52Q64 42 46 27Q44 36 24 50",
            "M27 47Q19 40 22 28Q16 16 32 17Q37 5 49 12Q58 3 66 14Q80 13 78 28L73 46L67 31L31 33Z",
          ][style]
        }
      />
      <g fill="#382737">
        <circle cx="40" cy="46" r="2" />
        <circle cx="60" cy="46" r="2" />
      </g>
      <path
        d="M45 56Q50 61 55 56"
        fill="none"
        stroke="#984c47"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {p.glasses && (
        <g stroke="#393052" strokeWidth="2" fill="none">
          <circle cx="40" cy="46" r="8" />
          <circle cx="60" cy="46" r="8" />
          <path d="M48 46H52" />
        </g>
      )}
    </svg>
  );
}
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
