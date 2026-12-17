import { useState } from "react";
import { Button, Frame, Note, Readout, Row, Segmented, Stack, Token } from "../../demo-kit";

const ON_HAND = 5;
type PromiseFrom = "on-hand" | "atp";
type Cart = { name: string; mark: string; held: number };

const START: Cart[] = [
  { name: "Cart A", mark: "A", held: 2 },
  { name: "Cart B", mark: "B", held: 1 },
];

function outcome(promised: number, wanted: number, atp: number, oversold: number): string {
  if (oversold > 0) {
    return `The shop promises ${promised}, but only ${atp} ${atp === 1 ? "unit is" : "units are"} free. Oversold by ${oversold}: a cart that pays will find its unit gone.`;
  }
  if (promised === 0) return "The shop shows sold out. It promises nothing it cannot ship.";
  const amount = promised < wanted ? `only ${promised}` : `${promised}`;
  return `The shop promises ${amount}. Every promise can ship, even if every cart pays.`;
}

export default function AvailableToPromiseDemo() {
  const [from, setFrom] = useState<PromiseFrom>("on-hand");
  const [carts, setCarts] = useState(START);
  const [wanted, setWanted] = useState(3);

  const held = carts.reduce((n, c) => n + c.held, 0);
  const atp = ON_HAND - held;
  const shown = from === "on-hand" ? ON_HAND : atp;
  const promised = Math.min(wanted, shown);
  const oversold = Math.max(0, promised - atp);

  const hold = (i: number, delta: 1 | -1) =>
    setCarts((cs) => cs.map((c, j) => (j === i ? { ...c, held: c.held + delta } : c)));

  const units = [
    ...carts.flatMap((c) => Array.from({ length: c.held }, () => ({ tone: "muted" as const, mark: c.mark, label: `Held by ${c.name}` }))),
    ...Array.from({ length: atp }, () => ({ tone: "accent" as const, mark: "", label: "Free" })),
  ];

  return (
    <Stack>
      <Segmented
        label="Promise from"
        options={[
          { value: "on-hand", label: "On hand" },
          { value: "atp", label: "Available-to-promise" },
        ]}
        value={from}
        onChange={setFrom}
      />

      <Frame title="Warehouse">
        <Stack>
          <Row>
            {units.map((u, i) => (
              <Token key={i} tone={u.tone} mark={u.mark} label={u.label} />
            ))}
          </Row>
          <Row>
            <Readout label="On hand" value={ON_HAND} />
            <Readout label="Held in carts" value={held} tone="muted" />
            <Readout label="Available-to-promise" value={atp} tone="accent" />
          </Row>
          {carts.map((c, i) => (
            <Row key={c.name} wrap={false}>
              <span>
                {c.name} holds {c.held}
              </span>
              <Button onClick={() => hold(i, 1)} disabled={atp === 0} label={`${c.name}: hold one more unit`}>
                Hold one
              </Button>
              <Button onClick={() => hold(i, -1)} disabled={c.held === 0} label={`${c.name}: release one unit`}>
                Release
              </Button>
            </Row>
          ))}
        </Stack>
      </Frame>

      <Frame title="Shop page · new customer">
        <Stack>
          <Readout label="In stock" value={shown} tone={from === "atp" ? "accent" : "neutral"} />
          <Row wrap={false}>
            <span>Wants</span>
            <Button onClick={() => setWanted((w) => w - 1)} disabled={wanted === 1} label="Want one fewer">
              −
            </Button>
            <strong aria-live="polite">{wanted}</strong>
            <Button onClick={() => setWanted((w) => w + 1)} disabled={wanted === ON_HAND} label="Want one more">
              +
            </Button>
          </Row>
          <Note tone={oversold > 0 ? "danger" : "ok"}>{outcome(promised, wanted, atp, oversold)}</Note>
        </Stack>
      </Frame>
    </Stack>
  );
}
