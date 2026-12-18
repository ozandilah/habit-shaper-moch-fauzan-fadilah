-- AlterTable
ALTER TABLE `habits` ADD COLUMN `schedule_mask` TINYINT UNSIGNED NOT NULL DEFAULT 127;

-- AlterTable
ALTER TABLE `habit_entries` ADD COLUMN `note` VARCHAR(500) NULL;
