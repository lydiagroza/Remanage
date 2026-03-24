import { Controller, Get, Param } from '@nestjs/common';
import { ControllerBase } from 'src/common/base/controller-base';
import {
  GetWorkspaceByIdEndpoint,
} from 'src/features/workspace/workspace/decorators';
import { TraceContextService } from 'src/infrastructure/tracing/trace-context.service';
import { WorkspaceService } from './workspace.service';

@Controller('workspace')
export class WorkspaceController extends ControllerBase {
  constructor(
    private readonly workspaceService: WorkspaceService,
    traceContext: TraceContextService,
  ) {
    super(traceContext);
  }

  @Get(':workspaceId')
  @GetWorkspaceByIdEndpoint()
  async getWorkspaceById(@Param('workspaceId') workspaceId: string) {
    const result = await this.workspaceService.getWorkspaceById(workspaceId);
    return this.handleResult(result);
  }
}
