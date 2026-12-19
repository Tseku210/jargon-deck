import { slug, type AuthoredTerm } from "../types";
import AvailableToPromiseDemo from "./available-to-promise.demo";

export default {
  kind: "authored",
  slug: slug("available-to-promise"),
  name: "Available-to-promise",
  aliases: ["ATP"],
  deck: "Commerce backend",
  definition: "How many items you can still promise to a new customer: what you have, minus what is already set aside for other orders.",
  example: "A bakery has 5 cakes, but 3 are set aside for phone orders. It can sell only 2 to someone who walks in.",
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
  Demo: AvailableToPromiseDemo,
} satisfies AuthoredTerm;
