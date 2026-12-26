# Follow-up 378: no scroll bar in either app

After [377](./377-face-id-is-a-screen-before-the-app.md), from the owner's iPhone (2026-12-25). It replaces «Phones keep it» in [374](./374-white-second-plan-and-fixes-seen-on-devices.md): phones no longer show the scroll bar either.

iOS draws the bar over the content at the right edge. In Perfil it stood over the rows' chevrons and the Face ID switch.

- Both apps, on phones and tablets: no vertical list, form, sheet, receipt, PDF or picker shows a scroll bar.
- The fades stay: the one behind the floating tab bar, which says that there is more below, and the one under a fixed title once the content has moved.
- On iOS a very long text inside «Comentario» still shows the system's own bar in that field: React Native has no setting for it.
- The admin web is not in this follow-up.

## Boards

None changes. No board of either app draws a scroll bar.
