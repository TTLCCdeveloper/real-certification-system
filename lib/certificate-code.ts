type CertificateCodeClient = {
  certificate: {
    findMany(args: {
      select: { certificate_code: true };
    }): Promise<{ certificate_code: string }[]>;
  };
};

const NEW_CODE_PATTERN = /^HITLC\d{2}\.\d{2}(\d+)$/i;
const LEGACY_BATCH_CODE_PATTERN = /\/(\d+)$/;

export function formatCertificateCode(sequence: number, issuedAt = new Date()) {
  const year = String(issuedAt.getFullYear()).slice(-2);
  const month = String(issuedAt.getMonth() + 1).padStart(2, "0");
  const certificateNumber = String(sequence).padStart(3, "0");

  return `HITLC${year}.${month}${certificateNumber}`;
}

function sequenceFromCertificateCode(code: string) {
  const newCodeMatch = code.match(NEW_CODE_PATTERN);
  if (newCodeMatch) return Number(newCodeMatch[1]);

  const legacyCodeMatch = code.match(LEGACY_BATCH_CODE_PATTERN);
  if (legacyCodeMatch) return Number(legacyCodeMatch[1]);

  return 0;
}

export async function generateCertificateCodes(
  client: CertificateCodeClient,
  quantity: number,
  issuedAt = new Date()
) {
  const existingCertificates = await client.certificate.findMany({
    select: { certificate_code: true },
  });

  const highestSequence = existingCertificates.reduce((max, cert) => {
    return Math.max(max, sequenceFromCertificateCode(cert.certificate_code));
  }, 0);

  return Array.from({ length: quantity }, (_, index) => {
    return formatCertificateCode(highestSequence + index + 1, issuedAt);
  });
}
