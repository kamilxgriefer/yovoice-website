/** Audit action names written by the Cloud Functions (writeAuditLog). */
const ACTION_LABELS: Record<string, string> = {
  assign_user_role: "Zmiana roli",
  bootstrap_super_admin: "Aktywacja właściciela",
  security_alert_non_owner_super_admin: "Alert: superAdmin poza właścicielem",
  ban_user: "Blokada konta",
  unban_user: "Zdjęcie blokady",
  warn_user: "Ostrzeżenie",
  communication_mute: "Wyciszenie",
  lift_communication_mute: "Zdjęcie wyciszenia",
  denied_sanction_attempt: "Odmowa kary (za wysoka dla roli)",
  report_claim: "Przejęcie zgłoszenia",
  report_release: "Zwolnienie zgłoszenia",
  report_resolve: "Rozwiązanie zgłoszenia",
  report_removeAndResolve: "Usunięcie treści i rozwiązanie",
  report_dismiss: "Odrzucenie zgłoszenia",
  delete_global_message: "Usunięcie wiadomości",
  delete_club: "Usunięcie serwera",
  remove_club_member: "Usunięcie członka serwera",
  remove_room_participant: "Usunięcie uczestnika rozmowy",
  marketing_integration_saved: "Zapis integracji",
  marketing_integration_removed: "Usunięcie integracji",
  marketing_item_decision: "Decyzja w kolejce zespołu",
  marketing_social_connect_link: "Link do podłączenia kanału",
  marketing_social_draft_created: "Szkic posta",
  marketing_social_post_scheduled: "Zaplanowanie posta",
  marketing_social_post_unscheduled: "Cofnięcie planu posta",
  marketing_social_post_deleted: "Usunięcie posta",
  marketing_sync_token_created: "Nowy token zespołu",
};

export function auditActionLabel(action: string): string {
  return ACTION_LABELS[action] ?? action.replace(/_/g, " ");
}
