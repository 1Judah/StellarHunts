import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { CreatePuzzleDto } from './dto/create-puzzle.dto';
import { UpdatePuzzleDto } from './dto/update-puzzle.dto';
import { PuzzleDifficulty } from './puzzle-difficulty.enum';

const validationPipe = new ValidationPipe({ transform: true });

const createPuzzle = (difficulty: string) => ({
  title: 'Puzzle',
  description: 'Puzzle description',
  difficulty,
  solution: 'solution',
});

describe('Puzzle difficulty validation', () => {
  it('accepts all supported difficulties when creating a puzzle', async () => {
    for (const difficulty of Object.values(PuzzleDifficulty)) {
      await expect(
        validationPipe.transform(createPuzzle(difficulty), {
          type: 'body',
          metatype: CreatePuzzleDto,
        }),
      ).resolves.toMatchObject({ difficulty });
    }
  });

  it('rejects unsupported difficulty values on create and update', async () => {
    await expect(
      validationPipe.transform(createPuzzle('impossible'), {
        type: 'body',
        metatype: CreatePuzzleDto,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    await expect(
      validationPipe.transform(
        { difficulty: 'impossible' },
        { type: 'body', metatype: UpdatePuzzleDto },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
