import { MigrationInterface, QueryRunner } from 'typeorm';

export class ValidatePuzzleDifficulty1740000000000
  implements MigrationInterface
{
  name = 'ValidatePuzzleDifficulty1740000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE "puzzles"
      SET "difficulty" = CASE LOWER(BTRIM("difficulty"))
        WHEN 'easy' THEN 'easy'
        WHEN 'medium' THEN 'medium'
        WHEN 'hard' THEN 'hard'
        WHEN 'expert' THEN 'expert'
        ELSE 'medium'
      END
    `);
    await queryRunner.query(`
      ALTER TABLE "puzzles"
      ADD CONSTRAINT "CHK_PUZZLES_DIFFICULTY"
      CHECK ("difficulty" IN ('easy', 'medium', 'hard', 'expert'))
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "puzzles" DROP CONSTRAINT "CHK_PUZZLES_DIFFICULTY"',
    );
  }
}
