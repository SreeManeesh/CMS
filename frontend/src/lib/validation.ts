export const NAME_REGEX = /^[A-Za-z\s.'-]{2,100}$/;
export const PHONE_REGEX = /^[0-9]{10}$/;
export const AADHAAR_REGEX = /^[0-9]{12}$/;
export const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
export const PASSPORT_REGEX = /^[A-Z][0-9]{7}$/;

export type IdentityDocumentType =
  | 'aadhaar_card'
  | 'pan_card'
  | 'passport'
  | 'driving_licence'
  | 'voter_id'
  | 'employee_id'
  | 'other';

export const DOCUMENT_TYPE_OPTIONS: Array<{ value: IdentityDocumentType; label: string }> = [
  { value: 'aadhaar_card', label: 'Aadhaar Card' },
  { value: 'pan_card', label: 'PAN Card' },
  { value: 'passport', label: 'Passport' },
  { value: 'driving_licence', label: 'Driving Licence' },
  { value: 'voter_id', label: 'Voter ID' },
  { value: 'employee_id', label: 'Employee ID' },
  { value: 'other', label: 'Other' },
];

export function validateFullName(value: string): string | null {
  if (!value.trim()) return 'Full name is required';
  if (!NAME_REGEX.test(value.trim())) return 'Name must contain only letters and spaces';
  return null;
}

export function validatePhone(value: string): string | null {
  if (!value) return null;
  if (!PHONE_REGEX.test(value.replace(/\D/g, ''))) return 'Phone must be exactly 10 digits';
  return null;
}

export function validateDocumentNumber(
  type: IdentityDocumentType | '',
  value: string,
): string | null {
  if (!type) return 'Document type is required';
  if (!value.trim()) return 'Document number is required';
  const normalized = value.trim().toUpperCase();
  switch (type) {
    case 'aadhaar_card':
      return AADHAAR_REGEX.test(value.replace(/\D/g, '')) ? null : 'Aadhaar must be 12 digits';
    case 'pan_card':
      return PAN_REGEX.test(normalized) ? null : 'Invalid PAN format (e.g. ABCDE1234F)';
    case 'passport':
      return PASSPORT_REGEX.test(normalized) ? null : 'Invalid passport format';
    case 'driving_licence':
    case 'voter_id':
    case 'employee_id':
    case 'other':
      return value.trim().length >= 3 ? null : 'Enter a valid document number';
    default:
      return null;
  }
}

export function mapRightsTypeToBackend(type: string): string {
  return type.toUpperCase();
}

export function mapRegulationToBackend(regulation: string): string {
  return regulation.toUpperCase();
}

export function mapPriorityToBackend(priority: string): string {
  return priority.toUpperCase();
}

export function mapChannelToBackend(channel: string): string {
  const map: Record<string, string> = {
    web: 'WEB',
    api: 'API',
    email: 'EMAIL',
    phone: 'PHONE',
    in_person: 'IN_PERSON',
  };
  return map[channel] || channel.toUpperCase();
}

export function normalizeRightsStatus(status?: string): string {
  if (!status) return 'received';
  return status.toLowerCase();
}
