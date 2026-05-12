require('dotenv').config();
const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const db = require('../../models');
const { Device } = db.device;
const { Topic } = db.topic;
const { TopicContent } = db.topicContent;

const deleteDevice = async (req, res) => {
  try {
    const { _id } = req.params;

    const data = await Device.findOneAndDelete({ _id });

    if (!data) {
      return res.status(StatusCodes.NOT_FOUND).send({
        status: StatusCodes.NOT_FOUND,
        message: ReasonPhrases.NOT_FOUND,
      });
    }

    const isExistDevice = await Device.findOne({
      deviceId: data.deviceId,
    });
    
    if (!isExistDevice) {
      await Promise.all([
        Topic.deleteMany({ deviceId: data.deviceId }),
        TopicContent.deleteMany({ deviceId: data.deviceId }),
      ]);
    }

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
  deleteDevice,
};
