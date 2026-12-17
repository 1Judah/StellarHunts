import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Check,
} from 'typeorm';
import { PuzzleDifficulty } from './puzzle-difficulty.enum';

@Entity('puzzles')
@Check(
  'CHK_PUZZLES_DIFFICULTY',
  `"difficulty" IN ('easy', 'medium', 'hard', 'expert')`,
)
export class Puzzle {
  @PrimaryGeneratedColumn('uuid') // Changed from auto-increment to UUID
  id: string;

  @Column({ length: 255 })
  title: string;

  @Column('text')
  description: string;

  @Column({ length: 50 })
  difficulty: PuzzleDifficulty;

  @Column({ nullable: true })
  hint?: string;

  @Column('text')
  solution: string;

  @Column({ nullable: true })
  rewardId?: string;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
