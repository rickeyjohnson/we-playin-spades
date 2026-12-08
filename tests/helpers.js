export const nil = (seat, blind = false) => ({ seat, blind });
export const team = (amount, o = {}) => ({ mode: 'team', amount, blind: !!o.blind, nils: o.nils ?? [] });
export const p = (seat, amount, o = {}) => ({ seat, amount: o.nil ? 0 : amount, blind: !!o.blind, nil: !!o.nil });
export const ind = (...players) => ({ mode: 'individual', players });
