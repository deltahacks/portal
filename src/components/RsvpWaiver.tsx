const Heading = ({ children }: { children: React.ReactNode }) => (
  <h4 className="pt-4 font-semibold text-black dark:text-white">{children}</h4>
);

// Event waiver shown in the RSVP modal. Content is taken from the Events
// team's waiver forms (Spicy Fire Noodle Challenge, Ping Pong).
const RsvpWaiver = () => (
  // tabIndex makes the scroll box reachable with Tab, so keyboard users can
  // scroll it with the arrow keys. Chrome does this for scroll boxes on its
  // own; Safari doesn't.
  <div
    tabIndex={0}
    role="region"
    aria-label="Event waiver"
    className="mt-4 min-h-32 flex-1 overflow-y-auto rounded-lg border border-neutral-300 p-4 text-sm leading-relaxed text-neutral-700 dark:border-neutral-700 dark:text-neutral-300"
  >
    <h3 className="font-bold text-black dark:text-white">
      Event Waiver and Release of Liability
    </h3>
    <p className="pt-2">
      By checking the box below, you release DeltaHacks from all liability,
      including financial responsibility, for any injuries that may occur at the
      event, regardless of whether the injuries are caused by negligence.
    </p>
    <p className="pt-2">
      Different events have different risks. The events below have elevated
      risks. Taking part in them is optional. If you choose to take part in any
      of them, you agree that:
    </p>
    <ul className="list-disc pl-5 pt-1">
      <li>You are taking part voluntarily.</li>
      <li>All risks have been made clear to you, and you accept them.</li>
      <li>
        You do not have any conditions that increase your likelihood of injury
        during the activity.
      </li>
    </ul>

    <Heading>Spicy Fire Noodle Challenge</Heading>
    <p className="pt-1">
      Risks include, but are not limited to, heartburn, nausea, indigestion,
      stomachaches, inflammation and allergic reactions.
    </p>
    <p className="pt-2">
      Dairy products will be provided during the event. You release DeltaHacks
      from all liability relating to your dietary restrictions.
    </p>
    <p className="pt-2">
      You confirm that the ingredients below are within your dietary concerns,
      including religious and health concerns:
    </p>
    <ul className="list-disc pl-5 pt-1">
      <li>
        <span className="font-medium">Noodles (76%):</span> wheat flour,
        modified starch (tapioca), palm oil, wheat gluten, salt, soybean oil,
        acidity regulators (E501, E500, E339, E330), onion seasoning mix
        (fructose, onion extract, garlic extract, salt, yeast extract, onion
        oil, flavour enhancer (E635)), thickener (E412), green tea flavouring,
        antioxidant (E306), colour (E101).
      </li>
      <li>
        <span className="font-medium">Sauce (23.2%):</span> water, sugar, soy
        sauce (water, soybeans, wheat, salt, fructose, flavour enhancer (E635),
        garlic, flavouring, sweetener (E960a)), chilli seasoning mix (chilli
        powder, maltodextrin, salt, sugar, onion, yeast extract, chilli extract,
        flavouring, garlic, soy protein, flavour enhancers (E631, E627, E621),
        colour (E160c)), maltodextrin, flavouring (contains soy, gluten),
        soybean oil, onion, chilli pepper, chilli seed oil, garlic, modified
        starch (potato), chilli extract, yeast extract, salt, colour (E160c),
        yeast extract seasoning mix (yeast extract, sugar, flavour enhancer
        (E635), maltodextrin, salt, acidity regulator (E330)), flavour enhancers
        (E635, E621), wheat starch, flavouring with chicken flavour (contains
        celery, soy), onion powder, black pepper powder, corn starch, rice
        powder, soy protein, garlic powder, glucose syrup, acidity regulator
        (E330), corn oil, emulsifier (E1442), fructose, thickener (E415), curry
        seasoning mix (curry spice mix, maltodextrin, salt, glucose syrup,
        flavouring, flavour enhancer (E635)), ginger flavouring, antioxidant
        (E306), palm oil.
      </li>
      <li>
        <span className="font-medium">Flakes (0.8%):</span> roasted sesame
        seeds, roasted laver (seaweed).
      </li>
    </ul>
    <p className="pt-2">
      <span className="font-medium">Contains:</span> wheat (gluten), soy,
      sesame, celery.
    </p>
    <p className="pt-1">
      <span className="font-medium">May contain:</span> crustaceans, eggs, fish,
      peanuts, milk, nuts, mustard and molluscs.
    </p>

    <Heading>Ping Pong Event / Tournament</Heading>
    <p className="pt-1">
      Risks include, but are not limited to, musculoskeletal injuries, eye
      injuries, and ankle and knee injuries.
    </p>
    <p className="pt-2">
      You agree to play safely and with caution. If you don{"'"}t, you may be
      removed from the Ping Pong event, or immediately removed from DeltaHacks
      and all future DeltaHacks events. Any overseeing DeltaHacks executive can
      make this decision.
    </p>

    <Heading>Agreement</Heading>
    <p className="pt-1">
      By checking the box below, you give up all rights to bring a lawsuit
      against DeltaHacks for any reason. You agree to make every effort to
      follow the safety precautions given in writing and explained verbally, and
      to ask for clarification when needed.
    </p>
  </div>
);

export default RsvpWaiver;
