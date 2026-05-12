const SnowflakeId = require('snowflake-id').default;

const currentYear = new Date().getFullYear();
const offset = (currentYear - 1970) * 31536000 * 1000;
const snowflake = new SnowflakeId({
  mid: 42,
  offset: offset,
});

const extractTimestampFromSnowflake = (id) => {
  return Number(BigInt(id) >> 22n) + offset;
};

const getLowerBoundIdByRangeDays = (timeRangeDays) => {
  const timeThreshold = Date.now() - timeRangeDays * 24 * 60 * 60 * 1000;
  return (BigInt(timeThreshold - snowflake.offset) << 22n).toString();
};

module.exports = { snowflake, extractTimestampFromSnowflake, getLowerBoundIdByRangeDays };
