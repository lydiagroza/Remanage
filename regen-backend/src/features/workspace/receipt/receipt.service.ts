import { Injectable } from '@nestjs/common';
import { ErrorOr } from 'src/common/config/result-pattern.config';
import { MutationResponse } from 'src/common/types/response.type';
import {
  CreateRecipeRequest,
  ReceiptBlobFile,
  GetReceiptsByWorkspaceRequest,
  ReceiptWorkspaceResponse,
} from 'src/features/workspace/receipt/contracts';
import { ReceiptBlobService } from 'src/features/workspace/receipt/service/receipt-blob.service';
import { ReceiptCreateService } from 'src/features/workspace/receipt/service/receipt-create.service';
import { ReceiptWorkspaceService } from 'src/features/workspace/receipt/service/receipt-workspace.service';

@Injectable()
export class ReceiptService {
  constructor(
    private readonly receiptBlobService: ReceiptBlobService,
    private readonly receiptCreateService: ReceiptCreateService,
    private readonly receiptWorkspaceService: ReceiptWorkspaceService,
  ) {}

  async addRecipe(
    workspaceId: string,
    userId: string,
    dto: CreateRecipeRequest,
    file: Express.Multer.File,
  ): Promise<ErrorOr<MutationResponse>> {
    return this.receiptCreateService.addRecipe(workspaceId, userId, dto, file);
  }

  async getWorkspaceReceipts(
    workspaceId: string,
    queryParams: GetReceiptsByWorkspaceRequest,
  ): Promise<ErrorOr<ReceiptWorkspaceResponse[]>> {
    return this.receiptWorkspaceService.getWorkspaceReceipts(
      workspaceId,
      queryParams,
    );
  }

  async getReceiptBlob(
    workspaceId: string,
    receiptId: string,
  ): Promise<ErrorOr<ReceiptBlobFile>> {
    return this.receiptBlobService.getReceiptBlob(workspaceId, receiptId);
  }
}
