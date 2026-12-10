// 3D icons for cards (docs/11-prompts-de-imagen.md, section 8): square, transparent, 256 px.
// They read well on both themes, so there is a single version of each.
export const CARD_ICONS = {
  createCircle: require('../../assets/images/icons/icon-create-circle.png'),
  joinCircle: require('../../assets/images/icons/icon-join-circle.png'),
  invite: require('../../assets/images/icons/icon-invite.png'),
  newGroup: require('../../assets/images/icons/icon-new-group.png'),
} as const;

export type CardIconName = keyof typeof CARD_ICONS;
