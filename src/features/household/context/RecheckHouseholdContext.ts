import { createContext } from "react";

/**
 * Checks again whether the signed-in person is in a household, and shows the
 * screen for people without one if not. Call it when they may have left.
 */
const RecheckHouseholdContext = createContext<() => void>(() => {});

export default RecheckHouseholdContext;
