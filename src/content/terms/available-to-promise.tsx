import { lazy } from "react";
import { slug, type AuthoredTerm } from "../types";

export default {
  kind: "authored",
  slug: slug("available-to-promise"),
  name: "Available-to-promise",
  aliases: ["ATP"],
  deck: "Commerce backend",
  definition:
    "The quantity you can still promise to a new order: the stock on hand minus the stock that is already committed to other orders.",
  cues: [
    "Two customers both see “1 left” and both check out. Which number should the cart have shown?",
    "On-hand stock says 5, but 3 are held in carts that have not paid yet. What do you call the 2?",
    "The cart, order intake and the shop page each compute “in stock” a little differently.",
  ],
  mine: "Your Available stock (Stock minus Holds). Put it in one pure function per Product, and make the cart, Order intake and the shop rule call only that function.",
  askAgent:
    "Put ATP in one pure function per Product. Make the cart, Order intake and the shop rule call only that function.",
  sources: [
    { label: "Wikipedia: Available-to-promise", url: "https://en.wikipedia.org/wiki/Available-to-promise" },
    {
      label: "Oracle JD Edwards: ATP calculation",
      url: "https://docs.oracle.com/en/applications/jd-edwards/supply-chain-manufacturing/9.2/eoarp/available-promise-calculation.html",
    },
  ],
  Demo: lazy(() => import("./available-to-promise.demo")),
  demoCaption: "On hand never changes when a cart holds a unit. Only the promise does.",
} satisfies AuthoredTerm;
