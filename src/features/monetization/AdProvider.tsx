// Ad slots for the day ads are switched on. No ad network is installed: a slot renders nothing
// until an AdNetwork is registered AND the ads_enabled flag is on AND the person consented.
import { createContext, useContext, type ReactNode } from 'react';

import { adDecision, OFF, type MonetizationState } from './model';

/** What an ad network adapter must provide. None is installed today. */
export interface AdNetwork {
  readonly id: string;
  /** Renders one banner. `personalized` must be honored (non-personalized request otherwise). */
  renderBanner(props: { placement: AdPlacement; personalized: boolean }): ReactNode;
}

/** Where ads may ever appear. Never on the map, in chats, or in safety and privacy screens. */
export type AdPlacement = 'settings_footer' | 'circles_list_footer';

type Ctx = { state: MonetizationState; network: AdNetwork | null };
const AdContext = createContext<Ctx>({ state: OFF, network: null });

export function AdProvider({
  state,
  network = null,
  children,
}: {
  state: MonetizationState;
  network?: AdNetwork | null;
  children: ReactNode;
}) {
  return <AdContext.Provider value={{ state, network }}>{children}</AdContext.Provider>;
}

export function AdSlot({ placement }: { placement: AdPlacement }) {
  const { state, network } = useContext(AdContext);
  const decision = adDecision(state);
  if (!network || !decision.show) return null;
  return <>{network.renderBanner({ placement, personalized: decision.personalized })}</>;
}
