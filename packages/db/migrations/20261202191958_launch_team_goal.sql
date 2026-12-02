ALTER TABLE "launch" ADD COLUMN "team_goal" integer;
ALTER TABLE "launch" ADD CONSTRAINT "launch_team_goal" CHECK (((team_goal IS NULL) OR ((team_goal >= 1) AND (team_goal <= 10000))));
