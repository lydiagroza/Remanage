export interface ReceiptBlobFile {
  data: Buffer;
  contentType: string;
  contentLength: number;
  fileName: string;
}
