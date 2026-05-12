require('dotenv').config();
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { Topic } = db.topic;

const getTopicLevels = async (req, res) => {
  try {
    const levels = await Topic.aggregate([
      {
        $group: {
          _id: '$level',
        },
      },
      {
        $sort: { _id: 1 },
      },
    ]);

    const levelList = levels.map((item) => item._id);

    res.status(StatusCodes.OK).json({
      status: StatusCodes.OK,
      message: ReasonPhrases.OK,
      data: levelList,
    });
  } catch (error) {
    console.error(error);
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).send({
      status: StatusCodes.INTERNAL_SERVER_ERROR,
      message: ReasonPhrases.INTERNAL_SERVER_ERROR,
    });
  }
};

module.exports = {
  getTopicLevels,
};
