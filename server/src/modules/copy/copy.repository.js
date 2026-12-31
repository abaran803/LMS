import BaseRepository from '#common/base/BaseRepository.js';
import { BOOK_COPY_MODEL, BOOK_COPY_PUBLIC_SELECT } from '#modules/copy/copy.constants.js';

export default class CopyRepository extends BaseRepository {
  constructor() {
    super(BOOK_COPY_MODEL, { softDelete: true, select: BOOK_COPY_PUBLIC_SELECT });
  }
  async lockForUpdate(id, tx) {
    const rows = await tx.$queryRaw`
      SELECT id, book_id as "bookId", status FROM book_copies
      WHERE id = ${id}::uuid AND deleted_at IS NULL
      FOR UPDATE`;
    return rows[0] ?? null;
  }
}
