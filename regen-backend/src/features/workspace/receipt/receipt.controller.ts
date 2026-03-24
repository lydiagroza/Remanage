import {
  Body,
  Controller,
  Get,
  Param,
  ParseFilePipeBuilder,
  Post,
  Req,
  Res,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { ControllerBase } from 'src/common/base/controller-base';
import {
  ErrorType,
  createException,
} from 'src/common/config/result-pattern.config';
import { AuthenticatedRequestWithWorkspace } from 'src/common/types/request.type';
import {
  CreateRecipeRequest,
  GetReceiptsByWorkspaceRequest,
} from 'src/features/workspace/receipt/contracts';
import {
  AddRecipeEndpoint,
  GetReceiptBlobEndpoint,
  GetReceiptsByWorkspaceEndpoint,
} from 'src/features/workspace/receipt/decorators';
import { TraceContextService } from 'src/infrastructure/tracing/trace-context.service';
import { ReceiptService } from './receipt.service';

const ALLOWED_RECEIPT_FILE_EXTENSIONS = /\.(jpg|jpeg|png|webp|pdf)$/i;

@Controller('workspace/receipt')
export class ReceiptController extends ControllerBase {
  constructor(
    private readonly receiptService: ReceiptService,
    traceContext: TraceContextService,
  ) {
    super(traceContext);
  }

  @Post()
  @AddRecipeEndpoint()
  @UseInterceptors(FileInterceptor('file'))
  async addRecipe(
    @Req() req: AuthenticatedRequestWithWorkspace,
    @Body() dto: CreateRecipeRequest,
    @UploadedFile(
      new ParseFilePipeBuilder()
        .addMaxSizeValidator({
          maxSize: 5 * 1024 * 1024,
        })
        .build({
          fileIsRequired: false,
          errorHttpStatusCode: 400,
        }),
    )
    file: Express.Multer.File,
  ) {
    if (!file) {
      throw createException({
        errorType: ErrorType.BadRequest,
        message: 'Recipe file is required',
        traceId: this.traceContext.getTraceId(),
      });
    }

    if (!ALLOWED_RECEIPT_FILE_EXTENSIONS.test(file.originalname)) {
      throw createException({
        errorType: ErrorType.BadRequest,
        message: 'Invalid file type. Allowed types: jpg, jpeg, png, webp, pdf',
        traceId: this.traceContext.getTraceId(),
      });
    }

    const result = await this.receiptService.addRecipe(
      req.workspaceId!,
      req.user.userId,
      dto,
      file,
    );
    return this.handleResult(result);
  }

  @Post('workspace')
  @GetReceiptsByWorkspaceEndpoint()
  async getWorkspaceReceipts(
    @Req() req: AuthenticatedRequestWithWorkspace,
    @Body() queryParams: GetReceiptsByWorkspaceRequest,
  ) {
    const result = await this.receiptService.getWorkspaceReceipts(
      req.workspaceId!,
      queryParams,
    );
    return this.handleResult(result);
  }

  @Get(':receiptId/blob')
  @GetReceiptBlobEndpoint()
  async getReceiptBlob(
    @Req() req: AuthenticatedRequestWithWorkspace,
    @Param('receiptId') receiptId: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.receiptService.getReceiptBlob(
      req.workspaceId!,
      receiptId,
    );
    const blob = this.handleResult(result);
    res.setHeader('Content-Type', blob.contentType);
    res.setHeader('Content-Length', blob.contentLength.toString());
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${blob.fileName.replace(/"/g, '')}"`,
    );

    return new StreamableFile(blob.data);
  }
}
