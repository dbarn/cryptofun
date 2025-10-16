import { Controller, Get } from '@nestjs/common';
import { AssetsService } from './assets.service';
import { AssetResponseDto } from './dto/asset-response.dto';

@Controller('assets')
export class AssetsController {
  constructor(private readonly assetsService: AssetsService) {}

  @Get()
  async listAssets(): Promise<AssetResponseDto[]> {
    return this.assetsService.getAssets();
  }
}
