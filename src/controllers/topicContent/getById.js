require('dotenv').config();
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { TopicContent, TopicContentPopulate } = db.topicContent;

const getTopicContentById = async (req, res) => {
  try {
    const { _id } = req.params;
    const data = await TopicContent.findOne({ _id })
      .populate(TopicContentPopulate)
      .lean();

    res.status(StatusCodes.OK).send({
      status: StatusCodes.OK,
      message: ReasonPhrases.OK,
      data,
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
  getTopicContentById,
};
