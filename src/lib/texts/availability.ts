/** Business availability (weekly schedules): errors and screen texts. */
export const AVAILABILITY_TXT = {
  pt: {
    errors: {
      EXISTING_BOOKINGS:
        "Este horário tem reservas futuras (pendentes ou confirmadas): não pode ser apagado, desativado nem mudar de dia ou horas. Podes fechá-lo a novas reservas.",
      CAPACITY_BELOW_BOOKED:
        "Há dias com mais pessoas reservadas do que esta lotação. Escolhe uma lotação igual ou maior do que as reservas existentes.",
      OVERLAPPING_AVAILABILITY:
        "Este horário sobrepõe-se a outro horário ativo no mesmo dia. Muda as horas ou desativa o outro primeiro.",
      NOT_OWNED:
        "Isto não pertence a um negócio teu (ou a sessão mudou). Recarrega a página e tenta de novo.",
      TIME_ORDER: "A hora final tem de ser depois da hora inicial.",
    },
    seats: (n: number) => (n === 1 ? "1 lugar" : `${n} lugares`),
    active: "Ativo",
    inactive: "Inativo",
    closed: "Fechado a novas reservas",
    loading: "A carregar horários…",
    empty: "Ainda não há horários. Sem horários, esta atividade não pode ser reservada.",
    newTitle: "Novo horário",
    editTitle: (label: string) => `Editar horário: ${label}`,
    cancelEdit: "Cancelar edição",
    deactivate: "Desativar",
    activate: "Ativar",
    remove: "Apagar horário",
    removeTitle: "Apagar este horário?",
    removeBody: (label: string) =>
      `${label}. Só é possível se não houver reservas futuras neste horário. Esta ação não se desfaz.`,
    removed: "Horário apagado.",
    activated: "Horário ativado.",
    deactivated: "Horário desativado.",
    working: "A atualizar…",
  },
  en: {
    errors: {
      EXISTING_BOOKINGS:
        "This schedule has future bookings (pending or confirmed): it can't be deleted, deactivated or moved to another day or time. You can close it to new bookings.",
      CAPACITY_BELOW_BOOKED:
        "Some days have more people booked than this capacity. Choose a capacity equal to or above the existing bookings.",
      OVERLAPPING_AVAILABILITY:
        "This schedule overlaps another active schedule on the same day. Change the times or deactivate the other one first.",
      NOT_OWNED:
        "This does not belong to one of your businesses (or the session changed). Reload the page and try again.",
      TIME_ORDER: "The end time must be after the start time.",
    },
    seats: (n: number) => (n === 1 ? "1 seat" : `${n} seats`),
    active: "Active",
    inactive: "Inactive",
    closed: "Closed to new bookings",
    loading: "Loading schedules…",
    empty: "No schedules yet. Without schedules, this activity can't be booked.",
    newTitle: "New schedule",
    editTitle: (label: string) => `Edit schedule: ${label}`,
    cancelEdit: "Cancel editing",
    deactivate: "Deactivate",
    activate: "Activate",
    remove: "Delete schedule",
    removeTitle: "Delete this schedule?",
    removeBody: (label: string) =>
      `${label}. Only possible when there are no future bookings for it. This can't be undone.`,
    removed: "Schedule deleted.",
    activated: "Schedule activated.",
    deactivated: "Schedule deactivated.",
    working: "Updating…",
  },
} as const;
