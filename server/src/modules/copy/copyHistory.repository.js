import BaseRepository from '#common/base/BaseRepository.js';
import {
  BOOK_COPY_HISTORY_MODEL,
  BOOK_COPY_HISTORY_PUBLIC_SELECT,
} from '#modules/copy/copy.constants.js';

export default class CopyHistoryRepository extends BaseRepository {
  constructor() {
    super(BOOK_COPY_HISTORY_MODEL, {
      softDelete: false,
      select: BOOK_COPY_HISTORY_PUBLIC_SELECT,
    });
  }
}
