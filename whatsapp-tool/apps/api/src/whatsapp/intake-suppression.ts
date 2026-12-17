import type { WhatsAppOptOutRepository } from "../db/repositories";
import type { InboundMessageEvent } from "./whatsapp.adapter";

export interface WhatsAppInstallationScope {
  workspaceId: string;
  installationId: string;
  businessAccountId: string;
  destinationPhoneNumberId: string;
}
export function validInstallationScope(scope: Pick<WhatsAppInstallationScope, "workspaceId" | "installationId">): boolean {
  return /^[1-9][0-9]{0,14}$/.test(scope.workspaceId) && /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(scope.installationId);
}

const STOP_WORDS = new Set(["STOP", "UNSUBSCRIBE", "OPT OUT"]);

function literalOptOut(event: InboundMessageEvent): boolean {
  // A button/list response may also normalize to kind=text. Only typed text
  // can become this new command; legacy Checkout controls are not redefined.
  const raw = event.raw;
  if (event.kind !== "text" || !raw || typeof raw !== "object" ||
      !("type" in raw) || raw.type !== "text") return false;
  const command = event.body.trim();
  return /^[A-Za-z ]+$/.test(command) && STOP_WORDS.has(command.toUpperCase());
}

export async function recordStrictOptOuts(
  scope: WhatsAppInstallationScope, events: InboundMessageEvent[], repo: WhatsAppOptOutRepository,
): Promise<void> {
  const commands = events.filter(literalOptOut);
  // Check all command identities before recording any. Do not reuse sender
  // names, raw display numbers, or optional fields to construct the key.
  if (commands.some(event => event.businessAccountId !== scope.businessAccountId ||
      event.destinationPhoneNumberId !== scope.destinationPhoneNumberId || !/^[1-9][0-9]{5,19}$/.test(event.from) ||
      !event.messageId || event.messageId.length > 512 || !/^[\x21-\x7e]+$/.test(event.messageId))) {
    throw new Error("Opt-out event identity is unavailable");
  }
  for (const event of commands) {
    await repo.revoke({ ...scope, senderWaId: event.from }, event.messageId);
  }
}
