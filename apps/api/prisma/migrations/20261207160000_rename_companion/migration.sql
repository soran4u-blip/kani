-- The companion was renamed from 'tolan' to 'hawre'. Foreign keys cascade on update,
-- so conversations, memories and versions follow the character row.
UPDATE "Character" SET "id" = 'hawre', "slug" = 'hawre', "avatarKey" = 'mountain_spirit'
WHERE "id" = 'tolan' AND NOT EXISTS (SELECT 1 FROM "Character" WHERE "id" = 'hawre');
UPDATE "User" SET "selectedCharacterId" = 'hawre' WHERE "selectedCharacterId" = 'tolan';
