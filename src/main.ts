import { BUILD_DATE, CARD_VERSION } from "./version";
import "./cards/bakalari-messages";
import "./cards/bakalari-grades-last";
import "./cards/bakalari-timetable";
import "./cards/bakalari-overview";
import "./cards/bakalari-grades-all";
import "./cards/bakalari-absence";
import "./cards/bakalari-homeworks";
import "./cards/bakalari-substitutions";
import "./cards/bakalari-events";
import "./cards/bakalari-certificates";
import "./cards/bakalari-measures";
import "./cards/bakalari-predictor";
import "./cards/bakalari-subjects";
import "./cards/bakalari-classfund";

console.info(
  `%c BAKALÁŘI CARDS %c ${CARD_VERSION} (${BUILD_DATE.slice(0, 10)}) `,
  "color: white; background: #03a9f4; font-weight: 700;",
  "color: #03a9f4; background: white; font-weight: 700;",
);
