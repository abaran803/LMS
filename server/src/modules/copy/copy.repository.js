import BaseRepository from '#common/base/BaseRepository.js';

export default class CopyRepository extends BaseRepository {
  async lockForUpdate(id, tx) {
    const rows = await tx.$queryRaw`
      SELECT id, book_id as "bookId", status FROM book_copies
      WHERE id = ${id}::uuid AND deleted_at IS NULL
      FOR UPDATE`;
    return rows[0] ?? null;
  }
}
